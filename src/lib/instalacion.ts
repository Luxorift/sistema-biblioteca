import { useSyncExternalStore } from 'react'

// Los tipos de TypeScript no incluyen este evento: solo lo tienen Chrome, Edge y Samsung.
interface PropuestaInstalar extends Event {
  prompt: () => Promise<void>
}

let propuesta: PropuestaInstalar | null = null
const interesados = new Set<() => void>()

function cambiar(nueva: PropuestaInstalar | null) {
  propuesta = nueva
  interesados.forEach((avisar) => avisar())
}

// El navegador lo avisa una sola vez, al abrir la página: hay que estar escuchando.
export function escucharInstalacion() {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault()
    cambiar(evento as PropuestaInstalar)
  })
  window.addEventListener('appinstalled', () => cambiar(null))
}

export function useInstalacion() {
  const actual = useSyncExternalStore(
    (avisar) => {
      interesados.add(avisar)
      return () => void interesados.delete(avisar)
    },
    () => propuesta,
  )
  return {
    instalada: window.matchMedia?.('(display-mode: standalone)').matches ?? false,
    instalar:
      actual &&
      (async () => {
        await actual.prompt()
        cambiar(null)
      }),
  }
}
