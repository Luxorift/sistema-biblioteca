import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Las piezas pesadas (Excel y el motor de la cámara) se guardan al usarlas por primera vez,
// para no gastar datos del celular en algo que quizá no se use.
const MAXIMO_BYTES = 400_000

/** Genera /sw.js con la lista de archivos de esta versión. */
function trabajarSinInternet(): Plugin {
  return {
    name: 'trabajar-sin-internet',
    apply: 'build',
    async generateBundle(_, paquete) {
      const generados = Object.values(paquete)
        .filter((archivo) => {
          if (!/\.(js|css|woff2)$/.test(archivo.fileName)) return false
          const esPrincipal = archivo.type === 'chunk' && archivo.isEntry
          const contenido = archivo.type === 'chunk' ? archivo.code : archivo.source
          return esPrincipal || contenido.length < MAXIMO_BYTES
        })
        .map(({ fileName }) => `/${fileName}`)
        .sort()
      const archivos = [
        '/index.html',
        '/favicon.svg',
        '/icono-192.png',
        '/manifest.webmanifest',
        ...generados,
      ]
      const plantilla = await readFile(
        new URL('./src/app/service-worker.js', import.meta.url),
        'utf8',
      )
      const version = createHash('sha256')
        .update(plantilla + Object.keys(paquete).sort().join())
        .digest('hex')
        .slice(0, 12)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: plantilla
          .replace('__VERSION__', version)
          .replace('__ARCHIVOS__', JSON.stringify(archivos)),
      })
    },
  }
}

// El alias "@" apunta a /src, así importamos con "@/lib/supabase" en vez de "../../lib/supabase".
export default defineConfig({
  plugins: [react(), tailwindcss(), trabajarSinInternet()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
