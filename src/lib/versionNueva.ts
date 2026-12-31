import { useSyncExternalStore } from 'react'

let hayVersionNueva = false
const oyentes = new Set<() => void>()

const archivoPrincipal = (pagina: Document) =>
  pagina.querySelector('script[type="module"][src]')?.getAttribute('src')

async function revisarVersion() {
  const respuesta = await fetch('/', { cache: 'no-store' })
  if (!respuesta.ok) return
  const publicada = new DOMParser().parseFromString(await respuesta.text(), 'text/html')
  if (archivoPrincipal(publicada) === archivoPrincipal(document)) return
  hayVersionNueva = true
  oyentes.forEach((avisar) => avisar())
}

/**
 * Al publicar una versión, los archivos cambian de nombre. Una pestaña abierta de antes
 * busca los anteriores y falla hasta que se recarga: aquí se detecta para poder avisarlo.
 */
export function vigilarVersion() {
  window.addEventListener(
    'vite:preloadError',
    () => void revisarVersion().catch(() => {}),
  )
}

export function useVersionNueva(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      oyentes.add(avisar)
      return () => oyentes.delete(avisar)
    },
    () => hayVersionNueva,
  )
}
