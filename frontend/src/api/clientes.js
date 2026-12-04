import api from './cliente.js'
import { PEDIDOS_POR_PAGINA } from '../utils/historial.js'

// Información de clientes para el administrador (HU-69).

// texto: nombre, apellido, correo o celular. Vacío trae todos.
export async function buscarClientes(texto = '', pagina) {
  const params = texto ? { buscar: texto } : {}
  if (pagina !== undefined) params.page = pagina
  const { data } = await api.get('/usuarios/clientes/', { params })
  // Durante un despliegue, el backend anterior aún puede devolver un arreglo.
  if (pagina !== undefined && Array.isArray(data)) {
    const inicio = (pagina - 1) * PEDIDOS_POR_PAGINA
    return { count: data.length, results: data.slice(inicio, inicio + PEDIDOS_POR_PAGINA) }
  }
  return data
}

// Ficha con contacto, direcciones e historial de pedidos.
export async function obtenerFichaCliente(id) {
  const { data } = await api.get(`/usuarios/clientes/${id}/`)
  return data
}
