export type CodigoBiblioteca = { tipo: 'persona' | 'libro'; codigo: string }
export type CodigoDesconocido = { tipo: 'desconocido'; motivo: string }
export type CodigoEscaneado = CodigoBiblioteca | CodigoDesconocido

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
  if (/^97[89]\d{10}$/.test(texto.replace(/[^A-Z0-9]/g, '')))
    return {
      tipo: 'desconocido',
      motivo:
        'Ese es el código de la editorial. Escanea la etiqueta de la biblioteca, que empieza con BIB-.',
    }
  return {
    tipo: 'desconocido',
    motivo:
      'Ese código no es de la biblioteca. Los libros empiezan con BIB- y las credenciales con PER-.',
  }
}
