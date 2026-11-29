// HU-21 · Lógica del carrito sin React, para poder probarla con Vitest.
//
// Una línea del carrito:
// {
//   id, producto: { id, nombre, imagen, precio_base },
//   tamano: { id, nombre, precio_adicional } | null,
//   adiciones: [{ adicion, nombre, precio, cantidad }],
//   exclusiones: [{ id, nombre }],   // id del ingrediente (ProductoInsumo) que se quita
//   cantidad, precio_unitario,       // precio_unitario lo confirma el backend
// }
// Los precios llegan del backend como texto ("20000.00"); aquí se suman como números.

// Cada cliente tiene su propio carrito en el navegador. Sin cliente no hay carrito.
// Carrito de quien todavía no inició sesión: puede ver el menú y armar el pedido;
// al entrar con su cuenta de cliente, ese carrito pasa a ser el suyo.
export const CLAVE_CARRITO_INVITADO = 'domipedidosx.carrito.invitado'

export function claveCarrito(usuario) {
  if (!usuario) return CLAVE_CARRITO_INVITADO
  if (usuario.rol !== 'cliente' || !usuario.email) return null
  return `domipedidosx.carrito.${usuario.email.toLowerCase()}`
}

// Al iniciar sesión, qué carrito se usa si el visitante ya había armado uno:
// gana el del visitante (lo acaba de armar para comprar) y hay que subirlo.
export function carritoAlIniciarSesion(invitado, local, servidor) {
  if (invitado?.lineas?.length > 0) return { carrito: invitado, subirLocal: true }
  return elegirCarritoInicial(local, servidor)
}

// HU-21: al iniciar sesión, qué carrito se usa. Si el servidor tiene productos, gana el
// del servidor (es el último que se guardó desde cualquier dispositivo). Si está vacío,
// se conserva el del navegador y hay que subirlo para que quede guardado.
export function elegirCarritoInicial(local, servidor) {
  if (servidor?.lineas?.length > 0) {
    return {
      carrito: { sedeId: servidor.sedeId ?? null, lineas: servidor.lineas, promocion: servidor.promocion ?? null },
      subirLocal: false,
    }
  }
  return { carrito: local, subirLocal: local.lineas.length > 0 }
}

// Precio de una unidad: base + tamaño + Σ(adición × cantidad). Sirve para la vista previa.
export function precioUnitario({ producto, tamano, adiciones = [] }) {
  const base = Number(producto.precio_base) + Number(tamano?.precio_adicional ?? 0)
  return adiciones.reduce((total, item) => total + Number(item.precio) * item.cantidad, base)
}

export function subtotalLinea(linea) {
  return Number(linea.precio_unitario) * linea.cantidad
}

export function subtotalCarrito(lineas) {
  return lineas.reduce((total, linea) => total + subtotalLinea(linea), 0)
}

export function cantidadArticulos(lineas) {
  return lineas.reduce((total, linea) => total + linea.cantidad, 0)
}

// Identifica la configuración de una línea, sin importar el orden de las adiciones
// o exclusiones. Dos líneas con la misma clave son la misma variante del producto.
export function claveVariante(linea) {
  if (linea.combo) {
    return `combo|${linea.combo.id}`
  }
  const { producto, tamano, adiciones = [], exclusiones = [] } = linea
  const partesAdiciones = adiciones
    .filter((item) => item.cantidad > 0)
    .map((item) => `${item.adicion}x${item.cantidad}`)
    .sort()
  const partesExclusiones = exclusiones.map((item) => String(item.id)).sort()
  return [
    producto.id,
    tamano?.id ?? '-',
    partesAdiciones.join(',') || '-',
    partesExclusiones.join(',') || '-',
  ].join('|')
}

// Línea con la misma configuración que `linea` (sin contar la línea `excluirId`).
export function buscarLineaIgual(lineas, linea, excluirId = null) {
  const clave = claveVariante(linea)
  return lineas.find((otra) => otra.id !== excluirId && claveVariante(otra) === clave) ?? null
}

// Si ya existe la misma variante se suma la cantidad; si no, entra como línea nueva.
export function agregarLinea(lineas, nueva) {
  const igual = buscarLineaIgual(lineas, nueva)
  if (!igual) return [...lineas, nueva]
  return lineas.map((linea) =>
    linea.id === igual.id
      ? { ...linea, cantidad: linea.cantidad + nueva.cantidad, precio_unitario: nueva.precio_unitario }
      : linea,
  )
}

// Edición de una línea. Si queda igual a otra línea, se fusionan en esa otra.
export function reemplazarLinea(lineas, id, nueva) {
  const sinLaAnterior = lineas.filter((linea) => linea.id !== id)
  if (buscarLineaIgual(sinLaAnterior, nueva)) return agregarLinea(sinLaAnterior, nueva)
  return lineas.map((linea) => (linea.id === id ? { ...nueva, id } : linea))
}

export function actualizarCantidad(lineas, id, cantidad) {
  if (cantidad < 1) return eliminarLinea(lineas, id)
  return lineas.map((linea) => (linea.id === id ? { ...linea, cantidad } : linea))
}

export function eliminarLinea(lineas, id) {
  return lineas.filter((linea) => linea.id !== id)
}

// Una adición y un ingrediente base con el mismo insumo se excluyen entre sí:
// no se puede quitar el queso y agregar queso extra a la vez.
// ingredientes y adiciones vienen del detalle del producto (HU-20);
// cantidades = { [adicion]: n } y exclusiones = Set de ids de ingrediente.
// Devuelve qué opción bloquea a cuál: { adiciones: { [adicion]: ingrediente }, ingredientes: { [id]: adicion } }.
export function bloqueosPorInsumo({ ingredientes, adiciones, cantidades, exclusiones }) {
  const bloqueos = { adiciones: {}, ingredientes: {} }
  for (const ingrediente of ingredientes) {
    for (const adicion of adiciones) {
      if (ingrediente.insumo !== adicion.insumo) continue
      if (exclusiones.has(ingrediente.id)) bloqueos.adiciones[adicion.adicion] = ingrediente
      if ((cantidades[adicion.adicion] ?? 0) > 0) bloqueos.ingredientes[ingrediente.id] = adicion
    }
  }
  return bloqueos
}

// Datos que espera POST /api/menu/sedes/<id>/carrito/linea/.
export function lineaParaValidar(linea) {
  return {
    producto: linea.producto.id,
    tamano: linea.tamano?.id ?? null,
    adiciones: (linea.adiciones ?? [])
      .filter((item) => item.cantidad > 0)
      .map((item) => ({ adicion: item.adicion, cantidad: item.cantidad })),
    exclusiones: (linea.exclusiones ?? []).map((item) => item.id),
    cantidad: linea.cantidad,
  }
}

export function comboParaValidar(linea) {
  return {
    combo: linea.combo.id,
    cantidad: linea.cantidad,
  }
}

// Tarifa fija provisional por sede para el PMV (Sprint 2) - HU-22
export const TARIFA_DOMICILIO_PROVISIONAL_DEFAULT = 4000

/**
 * Calcula el costo de domicilio provisional de la sede (HU-22).
 * Si el carrito está vacío (subtotal = 0), el domicilio no se cobra.
 */
export function domicilioCarrito(subtotal, tarifaSede = TARIFA_DOMICILIO_PROVISIONAL_DEFAULT) {
  return subtotal > 0 ? tarifaSede : 0
}

/**
 * Calcula el total definitivo a pagar: Subtotal + Domicilio (HU-22).
 */
export function totalCarrito(subtotal, domicilio) {
  return subtotal + domicilio
}

/**
 * Domicilio con la tarifa REAL de la zona de la dirección (HU-22).
 * Si la zona aún no se conoce (tarifa null o undefined) devuelve null: no se inventa un valor.
 */
export function domicilioDeZona(subtotal, tarifaZona) {
  if (tarifaZona == null) return null
  return domicilioCarrito(subtotal, Number(tarifaZona))
}

// HU-79 · A product deleted from the menu has to leave the carts that still have it

// Cart lines without the retired products, and the lines that were removed.
// `retiradosIds` comes from the server (validar-carrito)
export function quitarLineasRetiradas(lineas, retiradosIds) {
  const retirados = new Set(retiradosIds)
  const quitadas = lineas.filter((linea) => linea.producto && retirados.has(linea.producto.id))
  if (quitadas.length === 0) return { lineas, quitadas }
  return {
    lineas: lineas.filter((linea) => !linea.producto || !retirados.has(linea.producto.id)),
    quitadas,
  }
}

// Notice for the client, or null if nothing was removed
export function textoLineasQuitadas(quitadas) {
  const nombres = [...new Set(quitadas.map((linea) => linea.producto.nombre))]
  if (nombres.length === 0) return null
  if (nombres.length === 1) {
    return `"${nombres[0]}" ya no está en el menú y se quitó de tu carrito.`
  }
  const entreComillas = nombres.map((nombre) => `"${nombre}"`)
  const ultimo = entreComillas.pop()
  return `${entreComillas.join(', ')} y ${ultimo} ya no están en el menú y se quitaron de tu carrito.`
}

// HU-65 · Cálculo de descuento de una promoción sobre el subtotal del carrito
export function calcularDescuentoPromocion(subtotal, promocion) {
  if (!promocion || subtotal <= 0) return 0
  const valor = Number(promocion.valor ?? 0)
  if (valor <= 0) return 0
  const descuento =
    promocion.tipo_descuento === 'porcentaje' ? Math.round((subtotal * valor) / 100) : valor
  return Math.min(descuento, subtotal)
}

export function totalCarritoConDescuento(subtotal, descuento, domicilio) {
  return Math.max(0, subtotal - descuento) + domicilio
}