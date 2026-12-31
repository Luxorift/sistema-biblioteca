import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Genera /sw.js con la lista de archivos de esta versión. Van todos menos el motor de la
 * cámara: así una pestaña abierta sigue funcionando completa aunque se publique otra.
 */
function trabajarSinInternet(): Plugin {
  return {
    name: 'trabajar-sin-internet',
    apply: 'build',
    async generateBundle(_, paquete) {
      const generados = Object.keys(paquete)
        .filter((nombre) => /\.(js|css|woff2)$/.test(nombre))
        .map((nombre) => `/${nombre}`)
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
