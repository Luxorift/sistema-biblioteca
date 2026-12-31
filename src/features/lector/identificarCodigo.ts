import { leerIsbn } from '@/lib/isbn'

export type CodigoBiblioteca = { tipo: 'persona' | 'libro'; codigo: string }
/** El código de la editorial: es el mismo en todas las copias de un libro. */
export type CodigoIsbn = { tipo: 'isbn'; codigo: string }
export type CodigoDesconocido = { tipo: 'desconocido'; motivo: string }
export type CodigoEscaneado = CodigoBiblioteca | CodigoIsbn | CodigoDesconocido

export const MOTIVO_ISBN =
  'Ese es el código de la editorial. Escanea la etiqueta de la biblioteca, que empieza con BIB-.'

const TIPOS = { PER: 'persona', BIB: 'libro' } as const

// Reconoce si un código es de una persona (PER-000001) o de un libro (BIB-000001).
// Los lectores con el teclado en otro idioma cambian el guion: BIB'000001 también vale.
export function identificarCodigo(entrada: string): CodigoEscaneado {
  const texto = entrada.trim().toUpperCase()
  const partes = /^(PER|BIB)[^A-Z0-9]?(\d{6,})$/.exec(texto)
  if (partes) {
    const prefijo = partes[1] as keyof typeof TIPOS
    return { tipo: TIPOS[prefijo], codigo: `${prefijo}-${partes[2]}` }
  }
  if (/^97[89]/.test(texto)) {
    const isbn = leerIsbn(texto)
    if (isbn) return { tipo: 'isbn', codigo: isbn }
  }
  return {
    tipo: 'desconocido',
    motivo:
      'Ese código no es de la biblioteca. Los libros empiezan con BIB- y las credenciales con PER-.',
  }
}

// Al escribir a mano se perdonan los ceros: "bib-2" es BIB-000002. No vale para lo que
// lee la cámara o el lector, donde un código corto es una lectura incompleta.
export function completarCodigo(entrada: string): string {
  const partes = /^\s*(PER|BIB)[^A-Z0-9]*(\d{1,5})\s*$/i.exec(entrada)
  return partes ? `${partes[1]}-${partes[2].padStart(6, '0')}` : entrada
}
