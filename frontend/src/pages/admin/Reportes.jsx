import { useEffect, useState } from 'react'
import api from '../../api/cliente.js'
import { interpretarError } from '../../api/errores.js'
import { obtenerReporteTiempos } from '../../api/pedidos.js'
import Barra from '../../components/reportes/Barra.jsx'
import BotonExportar from '../../components/reportes/BotonExportar.jsx'
import Cifra from '../../components/reportes/Cifra.jsx'
import ReportePatrones from '../../components/reportes/ReportePatrones.jsx'
import ReporteVentas from '../../components/reportes/ReporteVentas.jsx'
import Alerta from '../../components/ui/Alerta.jsx'
import Boton from '../../components/ui/Boton.jsx'
import CampoTexto from '../../components/ui/CampoTexto.jsx'
import Paginador from '../../components/ui/Paginador.jsx'
import Selector from '../../components/ui/Selector.jsx'
import Tarjeta from '../../components/ui/Tarjeta.jsx'
import { AGRUPACIONES_VENTAS, rangoPorDefecto, rangoHoy, textoMinutos, validarRango } from '../../utils/reportes.js'

// Pestañas de la página de reportes
const REPORTES = [
  { valor: 'ventas', etiqueta: 'Ventas' }, // HU-71
  { valor: 'tiempos', etiqueta: 'Tiempos y desempeño' }, // HU-72
  { valor: 'demanda', etiqueta: 'Patrones de demanda' }, // HU-74
]

const DESCRIPCION_FASE = {
  aprobacion: 'De pendiente de aprobación a recibido (solo pedidos web)',
  preparacion: 'De recibido a listo para despacho',
  despacho: 'De listo para despacho a en camino',
  entrega: 'De en camino a entregado',
}

const REPARTIDORES_POR_PAGINA = 10

// HU-73 · Columnas de los CSV de tiempos: minutos como número (vacío si no hay dato)
const COLUMNAS_CSV_FASES = [
  { titulo: 'Fase', valor: (f) => f.nombre },
  { titulo: 'Descripción', valor: (f) => DESCRIPCION_FASE[f.fase] },
  { titulo: 'Promedio (min)', valor: (f) => f.promedio_minutos },
  { titulo: 'Pedidos', valor: (f) => f.pedidos },
]

const COLUMNAS_CSV_REPARTIDORES = [
  { titulo: 'Repartidor', valor: (r) => r.nombre },
  { titulo: 'Pedidos entregados', valor: (r) => r.pedidos_entregados },
  { titulo: 'Ciclo promedio (min)', valor: (r) => r.ciclo_promedio_minutos },
  { titulo: 'Reparto promedio (min)', valor: (r) => r.reparto_promedio_minutos },
]

function TiemposPorFase({ fases, datos }) {
  const maximo = Math.max(0, ...fases.map((f) => f.promedio_minutos ?? 0))
  return (
    <Tarjeta titulo="Tiempo promedio por fase">
      <div className="mb-3 flex justify-end">
        <BotonExportar tipo="tiempos-fases" datos={datos} columnas={COLUMNAS_CSV_FASES} filas={fases} />
      </div>
      <ul className="flex flex-col gap-4">
        {fases.map((fase) => (
          <li key={fase.fase} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium">{fase.nombre}</span>
              <span className="font-titulo font-semibold">{textoMinutos(fase.promedio_minutos)}</span>
            </div>
            <Barra
              etiqueta={fase.nombre}
              valor={fase.promedio_minutos}
              maximo={maximo}
              texto={textoMinutos(fase.promedio_minutos)}
            />
            <p className="text-xs text-texto-suave">
              {DESCRIPCION_FASE[fase.fase]} · {fase.pedidos} {fase.pedidos === 1 ? 'pedido' : 'pedidos'}
            </p>
          </li>
        ))}
      </ul>
    </Tarjeta>
  )
}

function DesempenoRepartidores({ repartidores, datos }) {
  const [pagina, setPagina] = useState(1)
  const paginas = Math.ceil(repartidores.length / REPARTIDORES_POR_PAGINA)
  const inicio = (pagina - 1) * REPARTIDORES_POR_PAGINA
  const repartidoresVisibles = repartidores.slice(inicio, inicio + REPARTIDORES_POR_PAGINA)
  const maximo = Math.max(0, ...repartidores.map((r) => r.pedidos_entregados))
  return (
    <Tarjeta titulo="Desempeño de los repartidores">
      <div className="mb-3 flex justify-end">
        <BotonExportar
          tipo="desempeno-repartidores"
          datos={datos}
          columnas={COLUMNAS_CSV_REPARTIDORES}
          filas={repartidores}
        />
      </div>
      {repartidores.length === 0 ? (
        <p className="text-texto-suave">Los pedidos entregados del rango no tienen repartidor asignado.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-texto-suave">
              <tr className="border-b border-borde">
                <th scope="col" className="py-2 pr-3 font-medium">Repartidor</th>
                <th scope="col" className="w-2/5 py-2 pr-3 font-medium">Pedidos entregados</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Ciclo promedio</th>
                <th scope="col" className="py-2 text-right font-medium">Reparto promedio</th>
              </tr>
            </thead>
            <tbody>
              {repartidoresVisibles.map((r) => (
                <tr key={r.id} className="border-b border-borde last:border-0">
                  <td className="py-2.5 pr-3 font-medium">{r.nombre}</td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-right tabular-nums">{r.pedidos_entregados}</span>
                      <div className="flex-1">
                        <Barra
                          etiqueta={r.nombre}
                          valor={r.pedidos_entregados}
                          maximo={maximo}
                          texto={`${r.pedidos_entregados} pedidos entregados`}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{textoMinutos(r.ciclo_promedio_minutos)}</td>
                  <td className="py-2.5 text-right tabular-nums">{textoMinutos(r.reparto_promedio_minutos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginador
        pagina={pagina}
        paginas={paginas}
        alCambiar={setPagina}
        etiqueta="Paginación del desempeño de repartidores"
      />
      <p className="mt-3 text-xs text-texto-suave">
        {datos.pedidos_entregados - repartidores.reduce((total, r) => total + r.pedidos_entregados, 0)}{' '}
        entregas medidas sin repartidor asignado. Ciclo: desde que se crea el pedido hasta que se entrega. Reparto: desde que está listo para despacho hasta
        que se entrega.
      </p>
    </Tarjeta>
  )
}

// HU-72 · Tiempos promedio por fase y desempeño de los repartidores
function ReporteTiempos({ consulta }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [consultaCargada, setConsultaCargada] = useState(null)

  useEffect(() => {
    let vigente = true
    obtenerReporteTiempos(consulta)
      .then((respuesta) => {
        if (!vigente) return
        setDatos(respuesta)
        setError(null)
      })
      .catch((fallo) => {
        if (!vigente) return
        const { general, campos } = interpretarError(fallo)
        setError(general ?? Object.values(campos)[0] ?? 'No se pudo generar el reporte.')
        setDatos(null)
      })
      .finally(() => vigente && setConsultaCargada(consulta))
    return () => {
      vigente = false
    }
  }, [consulta])

  const cargando = consultaCargada !== consulta

  return (
    <div className="flex flex-col gap-6">
      {cargando && <p role="status" className="text-texto-suave">Generando reporte…</p>}
      {!cargando && datos?.pedidos_creados != null && (
        <p className="text-sm text-texto-suave">
          Pedidos creados en el período, en cualquier estado{' '}
          <strong className="text-texto">{datos.pedidos_creados}</strong>
        </p>
      )}

      {!cargando && error && <Alerta tipo="error" titulo={error} />}

      {!cargando && datos?.sin_datos && (
        <Alerta tipo="info" titulo={datos.mensaje}>
          Prueba con un rango más amplio u otra sede. Para medir el ciclo se necesita la hora de entrega en el historial.
        </Alerta>
      )}

      {!cargando && datos && !datos.sin_datos && (
        <>
          <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2">
            <Cifra
              titulo="Entregas con hora registrada"
              valor={datos.pedidos_entregados}
              detalle={datos.pedidos_sin_hora_entrega > 0
                ? `${datos.pedidos_sin_hora_entrega} entregados sin hora registrada`
                : undefined}
            />
            <Cifra
              titulo="Ciclo promedio"
              valor={textoMinutos(datos.ciclo_promedio_minutos)}
              detalle="Desde que se crea el pedido hasta la entrega"
            />
          </section>
          <div className="grid gap-4 lg:grid-cols-[2fr_3fr] [&>*]:min-w-0">
            <TiemposPorFase fases={datos.fases} datos={datos} />
            <DesempenoRepartidores repartidores={datos.repartidores} datos={datos} />
          </div>
        </>
      )}
    </div>
  )
}

export default function Reportes() {
  const [reporte, setReporte] = useState(REPORTES[0].valor)
  const [sedes, setSedes] = useState([])
  const [filtros, setFiltros] = useState(() => ({
    ...rangoPorDefecto(), sede: '', agrupar: 'producto',
  }))
  const [consulta, setConsulta] = useState(filtros)
  const [errorRango, setErrorRango] = useState(null)

  function cambiar(campo) {
    return (e) => {
      setFiltros((actual) => ({ ...actual, [campo]: e.target.value }))
      setErrorRango(null)
    }
  }

  function consultar(e) {
    e.preventDefault()
    const problema = validarRango(filtros.desde, filtros.hasta)
    setErrorRango(problema)
    if (!problema) setConsulta({ ...filtros })
  }

  function verHoy() {
    const hoy = { ...filtros, ...rangoHoy() }
    setFiltros(hoy)
    setConsulta(hoy)
    setErrorRango(null)
  }

  useEffect(() => {
    api
      .get('/sedes/')
      .then(({ data }) => setSedes(Array.isArray(data) ? data : (data.results ?? [])))
      .catch(() => setSedes([]))
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold">Reportes</h1>
        <p className="text-texto-suave">Consulta cómo va el negocio en el rango de fechas que elijas.</p>
      </header>

      {REPORTES.length > 1 && (
        <div role="tablist" aria-label="Tipo de reporte" className="flex flex-wrap gap-2">
          {REPORTES.map((r) => (
            <button
              key={r.valor}
              type="button"
              role="tab"
              aria-selected={reporte === r.valor}
              onClick={() => setReporte(r.valor)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                reporte === r.valor ? 'bg-marca text-sobre-marca' : 'bg-superficie-alta text-texto hover:bg-borde'
              }`}
            >
              {r.etiqueta}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={consultar} noValidate className="flex flex-wrap items-start gap-3">
        <CampoTexto
          etiqueta="Desde" type="date" className="w-40 sm:w-44" value={filtros.desde}
          max={filtros.hasta || undefined} onChange={cambiar('desde')} error={errorRango}
        />
        <CampoTexto
          etiqueta="Hasta" type="date" className="w-40 sm:w-44" value={filtros.hasta}
          onChange={cambiar('hasta')}
        />
        <Selector
          etiqueta="Sede" name="sede" value={filtros.sede} onChange={cambiar('sede')}
          opciones={sedes.map((s) => ({
            valor: String(s.id), etiqueta: s.activa === false ? `${s.nombre} (inactiva)` : s.nombre,
          }))}
          textoVacio="Todas las sedes activas"
        />
        {reporte === 'ventas' && (
          <Selector
            etiqueta="Agrupar por" name="agrupar" value={filtros.agrupar} onChange={cambiar('agrupar')}
            opciones={AGRUPACIONES_VENTAS} sinOpcionVacia
          />
        )}
        <Boton tipo="submit" className="sm:mt-7">Generar reporte</Boton>
        <Boton variante="secundario" className="sm:mt-7" onClick={verHoy}>Hoy</Boton>
      </form>

      <p className="text-sm text-texto-suave">
        Período consultado {consulta.desde} a {consulta.hasta} ·{' '}
        {consulta.sede ? sedes.find((s) => String(s.id) === consulta.sede)?.nombre : 'Todas las sedes activas'} ·{' '}
        según la fecha de creación del pedido (hora de Bogotá)
      </p>

      {reporte === 'ventas' && <ReporteVentas consulta={consulta} />}
      {reporte === 'tiempos' && <ReporteTiempos consulta={consulta} />}
      {reporte === 'demanda' && <ReportePatrones consulta={consulta} />}
    </div>
  )
}
