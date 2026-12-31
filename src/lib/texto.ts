// Igual que normalizar_texto en la base: sin mayúsculas, tildes ni signos.
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// "garcia" encuentra "García". También admite el guion que algunos lectores de
// códigos cambian por otro signo (BIB'000001) según el idioma del teclado.
export function coincide(texto: string, busqueda: string): boolean {
  return normalizarTexto(texto).includes(normalizarTexto(busqueda))
}
