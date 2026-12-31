import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { esFaltaDeConexion, marcarSinConexion } from '@/lib/sinConexion/conexion'

const revisarConexion = (error: unknown) => {
  if (esFaltaDeConexion(error)) marcarSinConexion()
}
const UN_DIA_MS = 24 * 60 * 60 * 1000

// Un solo cliente de caché para todas las consultas a Supabase.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: revisarConexion }),
  mutationCache: new MutationCache({ onError: revisarConexion }),
  defaultOptions: {
    queries: {
      // Si se cortó internet, la consulta queda en pausa y no se pierde lo que se veía.
      retry: (fallos, error) => {
        revisarConexion(error)
        return esFaltaDeConexion(error) || fallos < 1
      },
      staleTime: 30_000,
      // Lo consultado hoy sigue disponible aunque se cambie de pantalla sin internet.
      gcTime: UN_DIA_MS,
      refetchOnWindowFocus: false,
    },
    // Sin internet se avisa al momento. Por defecto quedarían en espera y un préstamo se
    // registraría solo al volver la red, cuando el libro ya pudo prestarse a otra persona.
    mutations: { networkMode: 'always' },
  },
})
