import { onlineManager } from '@tanstack/react-query'
import { env } from '@/lib/env'

const REVISAR_CADA_MS = 10_000
const ESPERA_MAXIMA_MS = 8000

// El navegador solo sabe si hay red, no si hay internet: un wifi sin señal cuenta como
// conectado. Por eso también se mira si las consultas llegan a la base.
export function esFaltaDeConexion(error: unknown): boolean {
  const { name = '', message = '' } = (error ?? {}) as { name?: string; message?: string }
  return (
    name === 'TimeoutError' ||
    /failed to fetch|networkerror|load failed|timed out/i.test(message)
  )
}

// Basta con que el servidor responda, aunque sea con un error.
const llamarAlServidor = () =>
  fetch(env.supabaseUrl, {
    mode: 'no-cors',
    cache: 'no-store',
    signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
  })

let revision: number | undefined

/** Deja en pausa las consultas, conserva lo que ya se veía y espera a que vuelva la red. */
export function marcarSinConexion() {
  onlineManager.setOnline(false)
  revision ??= window.setInterval(() => {
    llamarAlServidor()
      .then(() => {
        window.clearInterval(revision)
        revision = undefined
        onlineManager.setOnline(true)
      })
      .catch(() => {})
  }, REVISAR_CADA_MS)
}

/** Al abrir el sistema se comprueba enseguida, sin esperar a que falle una consulta. */
export function vigilarConexion() {
  window.addEventListener('offline', marcarSinConexion)
  if (navigator.onLine) llamarAlServidor().catch(marcarSinConexion)
  else marcarSinConexion()
}
