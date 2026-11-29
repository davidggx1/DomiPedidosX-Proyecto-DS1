import { describe, expect, it } from 'vitest'
import { validarImagen } from './imagenCombo.js'

const archivo = (type, size) => ({ type, size })

describe('validarImagen', () => {
  it('acepta JPG y PNG de hasta 2 MB', () => {
    expect(validarImagen(archivo('image/png', 1024))).toBeNull()
    expect(validarImagen(archivo('image/jpeg', 2 * 1024 * 1024))).toBeNull()
  })

  it('rechaza otros formatos', () => {
    expect(validarImagen(archivo('image/gif', 1024))).toContain('JPG o PNG')
    expect(validarImagen(archivo('application/pdf', 1024))).toContain('JPG o PNG')
  })

  it('rechaza más de 2 MB', () => {
    expect(validarImagen(archivo('image/png', 2 * 1024 * 1024 + 1))).toContain('2 MB')
  })

  it('sin archivo no hay error', () => {
    expect(validarImagen(null)).toBeNull()
  })
})