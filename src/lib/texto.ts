// Igual que normalizar_texto en la base: sin mayúsculas, tildes ni signos.
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// "rosa garcia" encuentra "García López, Rosa": cada palabra puede estar en cualquier
// parte. También admite el guion que algunos lectores de códigos cambian por otro signo
// (BIB'000001) según el idioma del teclado.
export function coincide(texto: string, busqueda: string): boolean {
  const normalizado = normalizarTexto(texto)
  return busqueda
    .split(/\s+/)
    .every((palabra) => normalizado.includes(normalizarTexto(palabra)))
}
