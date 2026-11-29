// Utilidades de la tarjeta de combo del menú del cliente (HU-65).
// Van aparte de utils/combos.js, que es de la gestión de combos (HU-85).

// Una foto por producto distinto (un combo de 6 hamburguesas no repite la foto 6 veces).
export function fotosDelCombo(productos = [], maximo = 3) {
  const vistos = new Set()
  const fotos = []
  for (const item of productos) {
    if (!item.imagen || vistos.has(item.producto_id)) continue
    vistos.add(item.producto_id)
    fotos.push({ id: item.producto_id, imagen: item.imagen, nombre: item.nombre })
    if (fotos.length === maximo) break
  }
  return fotos
}

// "2026-12-31" -> "Disponible hasta el 31 de diciembre" (con el año si no es el actual).
// Se separa la fecha a mano: new Date("2026-12-31") la corre un día por la zona horaria.
export function textoDisponibleHasta(fecha, hoy = new Date()) {
  if (!fecha) return null
  const [anio, mes, dia] = String(fecha).split('-').map(Number)
  if (!anio || !mes || !dia) return null
  const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ]
  const sufijo = anio === hoy.getFullYear() ? '' : ` de ${anio}`
  return `Disponible hasta el ${dia} de ${MESES[mes - 1]}${sufijo}`
}