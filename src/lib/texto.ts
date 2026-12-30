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

// Repone el guion de una credencial escaneada: PER'000001 pasa a ser PER-000001.
export function normalizarCredencial(entrada: string): string {
  return entrada
    .trim()
    .toUpperCase()
    .replace(/^PER[^A-Z0-9]?(\d{6,})$/, 'PER-$1')
}
