import { useEffect, useId, useRef, useState } from 'react'
import { actualizarCombo, crearCombo, quitarImagenCombo, subirImagenCombo } from '../../api/combos.js'
import { interpretarError } from '../../api/errores.js'
import { listarSedes } from '../../api/sedes.js'
import { ROLES } from '../../auth/roles.js'
import { useAuth } from '../../auth/useAuth.js'
import { formatearPrecio } from '../../utils/formato.js'
import {
  ahorroCombo,
  armarCuerpoCombo,
  datosInicialesCombo,
  sumaIndividual,
  validarCombo,
} from '../../utils/combos.js'
import { validarImagen } from '../../utils/imagenCombo.js'
import Alerta from '../ui/Alerta.jsx'
import Boton from '../ui/Boton.jsx'
import CampoTexto from '../ui/CampoTexto.jsx'

// HU-85 · Crear o editar un combo. Sin `combo` es uno nuevo.
// `productos` es la lista del menú (activos). alGuardar(combo, fueEdicion) se llama al guardar.
export default function FormularioCombo({ combo = null, productos, alGuardar, alCancelar }) {
  const editando = Boolean(combo)
  const [datos, setDatos] = useState(() => datosInicialesCombo(combo))
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const idDescripcion = useId()

    // Imagen que verá el cliente en el menú (opcional).
  const [archivo, setArchivo] = useState(null)
  const [vistaPrevia, setVistaPrevia] = useState(null)
  const [quitarActual, setQuitarActual] = useState(false)
  const [errorImagen, setErrorImagen] = useState(null)
  const entradaImagen = useRef(null)

  // Libera la vista previa cuando cambia o el formulario se cierra.
  useEffect(() => {
    return () => {
      if (vistaPrevia) URL.revokeObjectURL(vistaPrevia)
    }
  }, [vistaPrevia])

  const imagenMostrada = vistaPrevia ?? (combo?.imagen && !quitarActual ? combo.imagen : null)

  function elegirImagen(evento) {
    const elegido = evento.target.files?.[0]
    if (!elegido) return
    const error = validarImagen(elegido)
    if (error) {
      setErrorImagen(error)
      evento.target.value = ''
      return
    }
    setErrorImagen(null)
    setQuitarActual(false)
    setArchivo(elegido)
    setVistaPrevia(URL.createObjectURL(elegido))
  }

  function limpiarSeleccion() {
    setArchivo(null)
    setVistaPrevia(null)
    if (entradaImagen.current) entradaImagen.current.value = ''
  }

  function quitarImagen() {
    setErrorImagen(null)
    if (archivo) limpiarSeleccion()
    else if (combo?.imagen) setQuitarActual(true)
  }

  // El administrador elige las sedes (varias) al crear y al editar; el operador siempre usa la suya.
  const { usuario } = useAuth()
  const esAdmin = usuario?.rol === ROLES.ADMINISTRADOR
  const [sedes, setSedes] = useState([])
  const [sedeIds, setSedeIds] = useState(() => (combo?.sedes_ids ?? []).map(String))

  useEffect(() => {
    if (!esAdmin) return undefined
    let activo = true
    listarSedes()
      .then((lista) => {
        if (activo) setSedes(lista.filter((sede) => sede.activa))
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [esAdmin])

  function alternarSede(id, marcado) {
    setSedeIds((actuales) =>
      marcado ? [...actuales, id] : actuales.filter((actual) => actual !== id),
    )
    quitarError('sedes')
  }

  function quitarError(nombre) {
    setErrores((actuales) => {
      if (!actuales[nombre]) return actuales
      const resto = { ...actuales }
      delete resto[nombre]
      return resto
    })
  }

  function cambiar(evento) {
    const { name, value } = evento.target
    setDatos((actuales) => ({ ...actuales, [name]: value }))
    quitarError(name)
  }

  function marcarProducto(producto, marcado) {
    setDatos((actuales) => {
      const lineas = { ...actuales.lineas }
      if (marcado) lineas[producto.id] = lineas[producto.id] ?? '1'
      else delete lineas[producto.id]
      return { ...actuales, lineas }
    })
    quitarError('productos')
    quitarError('precio')
  }

  function cambiarCantidad(producto, valor) {
    setDatos((actuales) => ({
      ...actuales,
      lineas: { ...actuales.lineas, [producto.id]: valor.replace(/\D/g, '') },
    }))
    quitarError('productos')
  }

  const suma = sumaIndividual(datos.lineas, productos)
  const ahorro = ahorroCombo(datos.precio, suma)

  async function enviar(evento) {
    evento.preventDefault()
    setErrorGeneral(null)

    const erroresLocales = validarCombo(datos, productos)
    if (esAdmin && sedeIds.length === 0) erroresLocales.sedes = 'Elige al menos una sede.'
    setErrores(erroresLocales)
    if (Object.keys(erroresLocales).length > 0) {
      setErrorGeneral('Revisa los campos marcados.')
      return
    }

    setGuardando(true)
    try {
      const cuerpo = armarCuerpoCombo(datos)
      // Solo las sedes activas: una sede desactivada que el combo aún tenga no se puede reenviar.
      if (esAdmin) {
        cuerpo.sedes = sedeIds
          .filter((id) => sedes.some((sede) => String(sede.id) === id))
          .map(Number)
      }
      const guardado = editando
        ? await actualizarCombo(combo.id, cuerpo)
        : await crearCombo(cuerpo)

      // La imagen viaja aparte (multipart). Si falla, el combo ya quedó guardado.
      let avisoImagen = null
      try {
        if (archivo) await subirImagenCombo(guardado.id, archivo)
        else if (quitarActual) await quitarImagenCombo(guardado.id)
      } catch (errorSubida) {
        const { general, campos } = interpretarError(errorSubida)
        avisoImagen = `El combo se guardó, pero la imagen no se pudo actualizar: ${campos.imagen ?? general}`
      }

      if (!editando) {
        setDatos(datosInicialesCombo(null))
        setSedeIds([])
        limpiarSeleccion()
      }
      alGuardar(guardado, editando, avisoImagen)
    } catch (error) {
      const { general, campos } = interpretarError(error)
      setErrores(campos)
      setErrorGeneral(campos.sedes ?? campos.sede ?? campos.non_field_errors ?? general)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">{editando ? 'Editar combo' : 'Nuevo combo'}</h2>

      {errorGeneral && <Alerta tipo="error" titulo={errorGeneral} />}

      {esAdmin && (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">Sedes donde se ofrece *</legend>
          {sedes.length === 0 ? (
            <p className="text-sm text-texto-suave">Cargando sedes…</p>
          ) : (
            <ul className="flex flex-col gap-1 rounded-lg border border-borde bg-fondo p-2">
              {sedes.map((sede) => (
                <li key={sede.id}>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={sedeIds.includes(String(sede.id))}
                      onChange={(evento) => alternarSede(String(sede.id), evento.target.checked)}
                    />
                    {sede.nombre}
                  </label>
                </li>
              ))}
            </ul>
          )}
          {errores.sedes && <p className="text-sm text-error">{errores.sedes}</p>}
        </fieldset>
      )}

      <CampoTexto
        etiqueta="Nombre"
        name="nombre"
        maxLength={100}
        requerido
        value={datos.nombre}
        onChange={cambiar}
        error={errores.nombre}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor={idDescripcion} className="text-sm font-medium">
          Descripción
        </label>
        <textarea
          id={idDescripcion}
          name="descripcion"
          rows={2}
          value={datos.descripcion}
          onChange={cambiar}
          className="w-full rounded-lg border border-borde bg-fondo p-2.5 text-texto"
        />
      </div>

            <div className="flex flex-col gap-2">
        <label htmlFor="imagen-combo" className="text-sm font-medium">
          Imagen del combo
        </label>
        {imagenMostrada && (
          <div className="flex items-center gap-3 rounded-lg border border-borde bg-[#17151a] p-2">
            <img src={imagenMostrada} alt="Vista previa del combo" className="h-24 w-auto rounded object-contain" />
            <Boton variante="peligro" onClick={quitarImagen}>
              Quitar imagen
            </Boton>
          </div>
        )}
        <input
          id="imagen-combo"
          ref={entradaImagen}
          type="file"
          accept="image/png,image/jpeg"
          onChange={elegirImagen}
          className="text-sm text-texto-suave file:mr-3 file:rounded-lg file:border file:border-borde file:bg-superficie-alta file:px-3 file:py-2 file:text-texto"
        />
        <p className="text-xs text-texto-suave">
          JPG o PNG, máximo 2 MB. Es la que ve el cliente en el menú; sin imagen se usa un collage de los productos.
        </p>
        {errorImagen && <p className="text-sm text-error">{errorImagen}</p>}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Productos del combo *</legend>
        {productos.length === 0 ? (
          <p className="text-sm text-texto-suave">No hay productos activos en el menú.</p>
        ) : (
          <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-lg border border-borde bg-fondo p-2">
            {productos.map((producto) => {
              const marcado = datos.lineas[producto.id] !== undefined
              return (
                <li key={producto.id} className="flex items-center justify-between gap-2">
                  <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={(evento) => marcarProducto(producto, evento.target.checked)}
                    />
                    <span className="truncate">{producto.nombre}</span>
                    <span className="text-texto-suave">{formatearPrecio(producto.precio_base)}</span>
                  </label>
                  {marcado && (
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`Cantidad de ${producto.nombre}`}
                      value={datos.lineas[producto.id]}
                      onChange={(evento) => cambiarCantidad(producto, evento.target.value)}
                      className="w-14 rounded-lg border border-borde bg-superficie p-1 text-center text-texto"
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {errores.productos && <p className="text-sm text-error">{errores.productos}</p>}
      </fieldset>

      <CampoTexto
        etiqueta="Precio del combo ($)"
        name="precio"
        inputMode="decimal"
        requerido
        ayuda={
          suma > 0
            ? `Total individual: ${formatearPrecio(suma)}. El precio debe ser menor.`
            : 'Debe ser menor que el total individual de los productos.'
        }
        value={datos.precio}
        onChange={cambiar}
        error={errores.precio}
      />
      {ahorro !== null && ahorro > 0 && (
        <p className="text-sm text-exito">El cliente ahorra {formatearPrecio(ahorro)}.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <CampoTexto
          etiqueta="Vigente desde"
          name="fecha_inicio"
          type="date"
          requerido
          value={datos.fecha_inicio}
          onChange={cambiar}
          error={errores.fecha_inicio}
        />
        <CampoTexto
          etiqueta="Vigente hasta"
          name="fecha_vencimiento"
          type="date"
          min={datos.fecha_inicio || undefined}
          requerido
          value={datos.fecha_vencimiento}
          onChange={cambiar}
          error={errores.fecha_vencimiento}
        />
      </div>

      <CampoTexto
        etiqueta="Cupo diario de usos"
        name="cupo_max_diario"
        inputMode="numeric"
        ayuda="Máximo de unidades del combo por día en cada sede. Vacío = sin límite. Se reinicia a las 00:00."
        value={datos.cupo_max_diario}
        onChange={cambiar}
        error={errores.cupo_max_diario}
      />

      <p className="text-sm text-texto-suave">
        Los cambios aplican a las compras que se hagan después de guardar. Los pedidos anteriores no cambian.
      </p>

      <div className="flex flex-wrap gap-2">
        <Boton tipo="submit" cargando={guardando}>
          {editando ? 'Guardar cambios' : 'Crear combo'}
        </Boton>
        {editando && (
          <Boton variante="secundario" onClick={alCancelar}>
            Cancelar
          </Boton>
        )}
      </div>
    </form>
  )
}