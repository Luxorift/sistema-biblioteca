import { useState } from 'react'

const FILAS_VISIBLES = 50

// Muestra una lista larga por partes: dibujar miles de filas vuelve lenta la pantalla.
// Al filtrar, si la página actual deja de existir se muestra la última disponible.
export function usePaginas<Fila>(filas: Fila[]) {
  const [elegida, setPagina] = useState(0)
  const paginas = Math.max(1, Math.ceil(filas.length / FILAS_VISIBLES))
  const pagina = Math.min(elegida, paginas - 1)
  return {
    visibles: filas.slice(pagina * FILAS_VISIBLES, (pagina + 1) * FILAS_VISIBLES),
    pagina,
    paginas,
    setPagina,
  }
}
