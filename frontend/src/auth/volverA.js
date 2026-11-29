// Página a la que vuelve alguien después de iniciar sesión, cuando el login lo pidió
// una página protegida (por ejemplo, confirmar el pedido que armó como visitante).
// Va en sessionStorage, y no solo en el estado del router, para sobrevivir al paso
// por "Crear cuenta" antes de iniciar sesión.
const CLAVE = 'domipedidosx.volverA'

export function recordarVolverA(ruta) {
  try {
    sessionStorage.setItem(CLAVE, ruta)
  } catch {
    // sin almacenamiento: después del login va a su página de inicio
  }
}

export function leerVolverA() {
  try {
    return sessionStorage.getItem(CLAVE)
  } catch {
    return null
  }
}

// Solo un cliente vuelve a la página pedida (el personal siempre va a la de su rol),
// y la ruta se usa una sola vez.
export function destinoTrasLogin(rol, rutaDelRol) {
  const ruta = leerVolverA()
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {
    // nada que borrar
  }
  return rol === 'cliente' && ruta?.startsWith('/') ? ruta : rutaDelRol
}
