import { fotosDelCombo, textoDisponibleHasta } from '../../utils/tarjetaCombo.js'
import { formatearPrecio } from '../../utils/formato.js'

// Destellos que se alternan según el id del combo.
const DESTELLOS = [
  { suave: '#e11d2e80', tenue: '#e11d2e33' },
  { suave: '#f59e0b73', tenue: '#f59e0b33' },
]

// Combo del menú del cliente: texto a la izquierda, collage de sus productos al centro
// sobre un destello y botón "Agregar +" a la derecha.
export default function TarjetaCombo({ combo, alAgregar }) {
  const {
    nombre, descripcion, productos_incluidos: incluidos = [], precio,
    suma_individual: suma, ahorro, cupo_restante: cupo, disponible,
    motivo_no_disponible: motivo, fecha_vencimiento: vence,
  } = combo
  const destello = DESTELLOS[Number(combo.id) % DESTELLOS.length]
  const fotos = fotosDelCombo(incluidos)
  const hasta = textoDisponibleHasta(vence)
  const resumen = incluidos.map((i) => `${i.cantidad}× ${i.nombre}`).join(' · ')
  const hayAhorro = Number(ahorro) > 0

  return (
    <article className="relative isolate rounded-2xl border border-white/10 bg-[#17151a] text-white shadow-lg">
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0"
          style={{ background: `radial-gradient(circle at 60% 55%, ${destello.suave}, transparent 60%)` }}
        />
        <div
          className="absolute -top-10 left-[52%] h-[160%] w-28 rotate-[28deg]"
          style={{ background: `linear-gradient(180deg, ${destello.tenue}, transparent 85%)` }}
        />
      </div>

      <div className="grid grid-cols-1 items-center gap-4 p-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e11d2e] px-3 py-1 font-titulo text-sm font-semibold">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
              <path d="M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" />
            </svg>
            Promo
          </span>

          <h3 className="font-titulo text-2xl font-bold leading-tight">{nombre}</h3>
          <p className="text-sm text-white/60">{descripcion || resumen}</p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {Number(suma) > Number(precio) && (
              <span className="text-sm text-white/50 line-through">{formatearPrecio(suma)}</span>
            )}
            <span className="font-titulo text-3xl font-bold">{formatearPrecio(precio)}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#14532d] px-3 py-1 text-sm font-semibold text-[#86efac]">
              {hayAhorro ? `Ahorras ${formatearPrecio(ahorro)}` : 'Precio especial'}
            </span>
          </div>

          {hasta && <p className="text-sm text-white/70">{hasta}</p>}

          {disponible && cupo !== null && cupo !== undefined && (
            <p className="flex items-center gap-2 text-sm font-semibold text-[#facc15]">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-[#facc15] text-xs font-bold text-black"
              >
                !
              </span>
              Quedan {cupo} disponibles hoy
            </p>
          )}
          {!disponible && motivo && <p className="text-sm text-aviso">{motivo}</p>}
        </div>

        <div
          aria-hidden="true"
          className={`flex h-44 items-center justify-center md:h-52 ${disponible ? '' : 'opacity-50 grayscale'}`}
        >
          {combo.imagen ? (
            <img
              src={combo.imagen}
              alt=""
              loading="lazy"
              className="h-full w-auto max-w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)]"
            />
          ) : (
            fotos.map((foto, i) => (
              <img
                key={foto.id}
                src={foto.imagen}
                alt=""
                loading="lazy"
                className="h-full w-auto max-w-[45%] object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)]"
                style={{ marginLeft: i === 0 ? 0 : '-1.5rem', zIndex: fotos.length - i }}
              />
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => alAgregar?.(combo)}
          disabled={!disponible}
          aria-label={disponible ? `Agregar ${nombre} al carrito` : `${nombre} no está disponible`}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f03a3a] to-[#c9170f] py-2 pl-5 pr-3 font-titulo font-semibold text-white shadow-[0_6px_16px_rgba(225,29,46,0.4)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none md:w-auto"
        >
          {disponible ? 'Agregar' : 'No disponible'}
          {disponible && (
            <span
              aria-hidden="true"
              className="flex size-6 items-center justify-center rounded-full bg-white text-lg font-bold leading-none text-[#c9170f]"
            >
              +
            </span>
          )}
        </button>
      </div>
    </article>
  )
}