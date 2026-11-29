import { describe, expect, it } from 'vitest'
import { fotosDelCombo, textoDisponibleHasta } from './tarjetaCombo.js'

describe('fotosDelCombo', () => {
  it('una sola foto por producto y solo los que tienen imagen', () => {
    const productos = [
      { producto_id: 1, nombre: 'Hamburguesa', imagen: 'a.png' },
      { producto_id: 1, nombre: 'Hamburguesa', imagen: 'a.png' },
      { producto_id: 2, nombre: 'Gaseosa', imagen: null },
      { producto_id: 3, nombre: 'Papas', imagen: 'c.png' },
    ]
    expect(fotosDelCombo(productos).map((f) => f.id)).toEqual([1, 3])
  })

  it('respeta el máximo', () => {
    const productos = [1, 2, 3, 4].map((id) => ({ producto_id: id, nombre: 'x', imagen: `${id}.png` }))
    expect(fotosDelCombo(productos, 3)).toHaveLength(3)
  })
})

describe('textoDisponibleHasta', () => {
  const hoy = new Date(2026, 10, 28)

  it('no corre la fecha por la zona horaria', () => {
    expect(textoDisponibleHasta('2026-12-31', hoy)).toBe('Disponible hasta el 31 de diciembre')
  })

  it('agrega el año si no es el actual', () => {
    expect(textoDisponibleHasta('2027-01-05', hoy)).toBe('Disponible hasta el 5 de enero de 2027')
  })

  it('devuelve null sin fecha o con formato inválido', () => {
    expect(textoDisponibleHasta(null, hoy)).toBeNull()
    expect(textoDisponibleHasta('hoy', hoy)).toBeNull()
  })
})