import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth.js'
import { recordarVolverA } from './volverA.js'

// Protege un grupo de rutas:
// - Sin sesión: redirige al login, que después lo devuelve a esta página.
//   Con `permitirInvitado` deja pasar sin sesión (el menú y el carrito son públicos).
// - Con sesión pero con otro rol: redirige a "No autorizado".
export default function RutaProtegida({ roles, permitirInvitado = false }) {
  const { usuario } = useAuth()
  const ubicacion = useLocation()

  if (!usuario) {
    if (permitirInvitado) return <Outlet />
    recordarVolverA(ubicacion.pathname)
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to="/no-autorizado" replace />
  }

  return <Outlet />
}
