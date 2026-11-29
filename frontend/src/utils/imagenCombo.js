// Reglas de la imagen del combo: las mismas del backend (JPG o PNG, máximo 2 MB).
export const TAMANO_MAX_BYTES = 2 * 1024 * 1024
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png']

// Devuelve el mensaje de error, o null si el archivo es válido.
export function validarImagen(archivo) {
  if (!archivo) return null
  if (!TIPOS_IMAGEN.includes(archivo.type)) return 'Formato no permitido. Usa JPG o PNG.'
  if (archivo.size > TAMANO_MAX_BYTES) return 'La imagen no puede superar 2 MB.'
  return null
}