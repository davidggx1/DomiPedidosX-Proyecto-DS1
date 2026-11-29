import { useEffect, useState } from 'react'
import { listarDirecciones } from '../api/direcciones.js'
import { validarCoberturaDireccion } from '../api/sedes.js'
import { useAuth } from '../auth/useAuth.js'

// Datos de la zona donde cae la dirección principal del cliente (o la primera):
// el pedido mínimo (HU-57) y la tarifa de domicilio (HU-22), de la sede del carrito.
// Mientras carga, o si no se puede determinar, devuelve null en los dos: en ese caso
// el carrito no bloquea nada, no inventa un domicilio y el backend valida al confirmar.
export function useZonaEntrega(sedeId) {
  const [zona, setZona] = useState(null)
  // Un visitante sin sesión no tiene direcciones: el domicilio y el mínimo se ven al confirmar
  const { usuario } = useAuth()
  const esCliente = usuario?.rol === 'cliente'

  useEffect(() => {
    if (!esCliente) return undefined
    let activo = true
    listarDirecciones()
      .then((data) => {
        const lista = Array.isArray(data) ? data : (data?.results ?? [])
        const direccion = lista.find((d) => d.es_principal) ?? lista[0]
        if (!direccion) return null
        return validarCoberturaDireccion(direccion.latitud, direccion.longitud, sedeId)
      })
      .then((cobertura) => {
        if (activo && cobertura?.cubierto) {
          setZona({
            pedidoMinimo: cobertura.sede.pedido_minimo ?? 0,
            tarifaDomicilio: cobertura.sede.tarifa_domicilio ?? null,
          })
        }
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [sedeId, esCliente])

  const datos = esCliente ? zona : null
  return { pedidoMinimo: datos?.pedidoMinimo ?? null, tarifaDomicilio: datos?.tarifaDomicilio ?? null }
}