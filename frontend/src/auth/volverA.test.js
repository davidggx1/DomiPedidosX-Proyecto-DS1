import { beforeEach, describe, expect, it } from 'vitest'
import { destinoTrasLogin, leerVolverA, recordarVolverA } from './volverA.js'

function sessionStorageDePrueba() {
  const datos = new Map()
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  }
}

describe('volver a la página pedida después del login', () => {
  beforeEach(() => {
    globalThis.sessionStorage = sessionStorageDePrueba()
  })

  it('el cliente vuelve a confirmar su pedido, una sola vez', () => {
    recordarVolverA('/checkout')
    expect(destinoTrasLogin('cliente', '/menu')).toBe('/checkout')
    expect(leerVolverA()).toBeNull()
    expect(destinoTrasLogin('cliente', '/menu')).toBe('/menu')
  })

  it('el personal siempre va a la página de su rol', () => {
    recordarVolverA('/checkout')
    expect(destinoTrasLogin('operador', '/operador')).toBe('/operador')
    expect(leerVolverA()).toBeNull()
  })

  it('sin página guardada va a la de su rol', () => {
    expect(destinoTrasLogin('cliente', '/menu')).toBe('/menu')
  })
})
