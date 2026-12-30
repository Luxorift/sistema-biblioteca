// Supabase entrega como máximo 1.000 filas por consulta y no avisa cuando recorta.
// Las listas que pueden crecer (copias, personas, préstamos…) se piden por páginas.
const FILAS_POR_PAGINA = 1000

interface PaginaConsulta {
  data: unknown[] | null
  error: unknown
  count: number | null
}

/**
 * La consulta debe pedir `{ count: 'exact' }` y un orden por columnas únicas;
 * sin ese orden, una fila podría repetirse o faltar entre páginas.
 */
export async function traerTodo<Fila>(
  pedirPagina: (desde: number, hasta: number) => PromiseLike<PaginaConsulta>,
): Promise<Fila[]> {
  const leer = async (desde: number, hasta: number) => {
    const pagina = await pedirPagina(desde, hasta)
    if (pagina.error) throw pagina.error
    return { filas: (pagina.data ?? []) as Fila[], total: pagina.count ?? 0 }
  }

  const primera = await leer(0, FILAS_POR_PAGINA - 1)
  // El servidor puede tener un límite menor: se avanza según lo que entregó.
  const tamano = primera.filas.length
  if (tamano === 0 || tamano >= primera.total) return primera.filas

  const paginas = Math.ceil(primera.total / tamano) - 1
  const restantes = await Promise.all(
    Array.from({ length: paginas }, (_, indice) => {
      const desde = (indice + 1) * tamano
      return leer(desde, desde + tamano - 1)
    }),
  )
  return [primera, ...restantes].flatMap((pagina) => pagina.filas)
}
