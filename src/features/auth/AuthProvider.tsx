import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { borrarCopia } from '@/lib/sinConexion/copiaLocal'
import { supabase } from '@/lib/supabase'
import { cerrarSesion, obtenerPerfil } from './api'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { sesionGuardada } from './sesionGuardada'

// Con la sesión vencida, Supabase insiste medio minuto antes de aceptar que no hay red.
const ESPERA_SESION_MS = 4000

// Mantiene la sesión de Supabase y el perfil (rol) del usuario disponibles para toda la app.
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [verificandoSesion, setVerificandoSesion] = useState(true)
  const [recuperando, setRecuperando] = useState(false)

  useEffect(() => {
    const espera = window.setTimeout(
      () => {
        const guardada = sesionGuardada()
        if (!guardada) return
        setSession((actual) => actual ?? guardada)
        setVerificandoSesion(false)
      },
      navigator.onLine ? ESPERA_SESION_MS : 0,
    )

    // Sesión guardada de visitas anteriores (el navegador la conserva).
    supabase.auth
      .getSession()
      .then(({ data, error }) =>
        setSession(data.session ?? (error ? sesionGuardada() : null)),
      )
      .catch(() => setSession(null))
      .finally(() => {
        window.clearTimeout(espera)
        setVerificandoSesion(false)
      })

    // Se dispara al iniciar o cerrar sesión. Aquí solo se guarda el estado.
    const { data } = supabase.auth.onAuthStateChange((evento, nuevaSesion) => {
      setSession(nuevaSesion ?? (evento === 'INITIAL_SESSION' ? sesionGuardada() : null))
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
      if (evento === 'SIGNED_OUT') {
        // También cuando la sesión se cierra desde otra pestaña o caduca.
        setRecuperando(false)
        queryClient.clear()
        void borrarCopia()
      }
    })
    return () => {
      window.clearTimeout(espera)
      data.subscription.unsubscribe()
    }
  }, [queryClient])

  const usuarioId = session?.user.id
  const consultaPerfil = useQuery({
    queryKey: ['perfil', usuarioId],
    queryFn: () => obtenerPerfil(usuarioId!),
    enabled: Boolean(usuarioId),
  })

  const { refetch } = consultaPerfil
  // Sin internet la consulta queda en pausa en lugar de fallar: también es falta de conexión.
  const errorConexion =
    consultaPerfil.data === undefined &&
    (consultaPerfil.isError || consultaPerfil.isPaused)

  const valor = useMemo<AuthContextValue>(
    () => ({
      session,
      perfil: consultaPerfil.data ?? null,
      cargando: verificandoSesion || consultaPerfil.isLoading,
      errorConexion,
      reintentar: () => void refetch(),
      recuperando,
      terminarRecuperacion: () => setRecuperando(false),
      salir: async () => {
        await cerrarSesion()
        setSession(null)
        // No dejar datos del usuario anterior en memoria ni guardados en el equipo.
        queryClient.clear()
        await borrarCopia()
      },
    }),
    [
      session,
      consultaPerfil.data,
      consultaPerfil.isLoading,
      errorConexion,
      refetch,
      recuperando,
      verificandoSesion,
      queryClient,
    ],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
