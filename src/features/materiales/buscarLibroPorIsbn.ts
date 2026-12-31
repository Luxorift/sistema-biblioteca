/** Lo que se sabe de un libro a partir del código de su contratapa. */
export interface DatosLibro {
  titulo: string
  autores: string[]
  editorial: string
  anio: number | null
}

const ESPERA_MAXIMA_MS = 8000
const MAXIMO_TITULO = 300

async function consultar<Respuesta>(direccion: string): Promise<Respuesta> {
  const respuesta = await fetch(direccion, {
    signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
  })
  if (!respuesta.ok) throw new Error(`Respuesta ${respuesta.status}`)
  return respuesta.json() as Promise<Respuesta>
}

// Las fechas llegan como "2010", "March 2010" o "2010-03-01".
function leerAnio(fecha = ''): number | null {
  const anio = Number(/\b(1[4-9]|20)\d{2}\b/.exec(fecha)?.[0])
  return anio && anio <= new Date().getFullYear() + 1 ? anio : null
}

const unirTitulo = (titulo: string, subtitulo?: string) =>
  [titulo, subtitulo].filter(Boolean).join(': ').slice(0, MAXIMO_TITULO)

interface LibroOpenLibrary {
  title?: string
  subtitle?: string
  authors?: { name: string }[]
  publishers?: { name: string }[]
  publish_date?: string
}

async function buscarEnOpenLibrary(isbn: string): Promise<DatosLibro | null> {
  const datos = await consultar<Record<string, LibroOpenLibrary>>(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
  )
  const libro = datos[`ISBN:${isbn}`]
  if (!libro?.title) return null
  return {
    titulo: unirTitulo(libro.title, libro.subtitle),
    autores: (libro.authors ?? []).map(({ name }) => name),
    editorial: libro.publishers?.[0]?.name ?? '',
    anio: leerAnio(libro.publish_date),
  }
}

interface RespuestaGoogle {
  items?: {
    volumeInfo: {
      title?: string
      subtitle?: string
      authors?: string[]
      publisher?: string
      publishedDate?: string
    }
  }[]
}

async function buscarEnGoogle(isbn: string): Promise<DatosLibro | null> {
  const datos = await consultar<RespuestaGoogle>(
    `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`,
  )
  const libro = datos.items?.[0]?.volumeInfo
  if (!libro?.title) return null
  return {
    titulo: unirTitulo(libro.title, libro.subtitle),
    autores: libro.authors ?? [],
    editorial: libro.publisher ?? '',
    anio: leerAnio(libro.publishedDate),
  }
}

/**
 * Consulta dos catálogos públicos y gratuitos; solo se les envía el ISBN. Null si
 * ninguno lo tiene: pasa con varios libros escolares. Falla si no respondió ninguno.
 */
export async function buscarLibroPorIsbn(isbn: string): Promise<DatosLibro | null> {
  let respondio = false
  for (const buscar of [buscarEnOpenLibrary, buscarEnGoogle]) {
    try {
      const libro = await buscar(isbn)
      if (libro) return libro
      respondio = true
    } catch {
      // Se prueba con el siguiente catálogo.
    }
  }
  if (!respondio) throw new Error('Ningún catálogo respondió.')
  return null
}
