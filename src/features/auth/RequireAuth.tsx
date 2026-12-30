import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoadingScreen } from '@/components/feedback/LoadingScreen'
import { NoAccessPage } from './NoAccessPage'
import { SinConexionPage } from './SinConexionPage'
import type { Rol } from './types'
import { useAuth } from './useAuth'

interface RequireAuthProps {
  /** Si se indica, solo esos roles pueden entrar. Ej: <RequireAuth roles={['admin']} /> */
  roles?: Rol[]
}

// Protege un grupo de rutas: exige sesión, perfil activo y (opcionalmente) un rol.
export function RequireAuth({ roles }: RequireAuthProps) {
  const { session, perfil, cargando, errorConexion, recuperando } = useAuth()
  const ubicacion = useLocation()

  if (cargando) return <LoadingScreen />
  if (!session)
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  if (recuperando) return <Navigate to="/nueva-contrasena" replace />
  if (errorConexion) return <SinConexionPage />
  if (!perfil || !perfil.activo) return <NoAccessPage />
  if (roles && !roles.includes(perfil.rol)) return <Navigate to="/" replace />

  return <Outlet />
}
