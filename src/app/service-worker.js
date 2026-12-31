// Guarda los archivos del sistema para que abra sin internet. No toca los datos: las
// consultas a la base siempre van a la red. vite.config.ts completa las dos constantes.
const VERSION = '__VERSION__'
const ARCHIVOS = __ARCHIVOS__

const CACHE = `biblioteca-${VERSION}`
const PORTADA = '/index.html'
const ESPERA_MAXIMA_MS = 5000

self.addEventListener('install', (evento) => {
  const pedidos = ARCHIVOS.map((archivo) => new Request(archivo, { cache: 'no-cache' }))
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(pedidos)))
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((nombre) => nombre.startsWith('biblioteca-') && nombre !== CACHE)
            .map((nombre) => caches.delete(nombre)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

// Con internet se abre siempre la versión más reciente; sin él, la guardada.
async function abrirPagina(pedido) {
  try {
    return await fetch(pedido, { signal: AbortSignal.timeout(ESPERA_MAXIMA_MS) })
  } catch {
    return (await caches.match(PORTADA)) ?? Response.error()
  }
}

// El nombre de estos archivos cambia con su contenido: si está guardado, sirve.
async function abrirArchivo(pedido) {
  const guardado = await caches.match(pedido)
  if (guardado) return guardado
  const respuesta = await fetch(pedido)
  // Un archivo de una versión anterior ya no existe y el servidor responde la portada.
  const esPortada = respuesta.headers.get('content-type')?.includes('text/html')
  if (respuesta.ok && !esPortada) {
    const copia = respuesta.clone()
    void caches.open(CACHE).then((cache) => cache.put(pedido, copia))
  }
  return respuesta
}

self.addEventListener('fetch', (evento) => {
  const { request: pedido } = evento
  const direccion = new URL(pedido.url)
  if (pedido.method !== 'GET' || direccion.origin !== self.location.origin) return
  if (pedido.mode === 'navigate') evento.respondWith(abrirPagina(pedido))
  else if (
    direccion.pathname.startsWith('/assets/') ||
    ARCHIVOS.includes(direccion.pathname)
  )
    evento.respondWith(abrirArchivo(pedido))
})
