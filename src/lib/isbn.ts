const digitoFinal13 = (doce: string) =>
  (10 -
    ([...doce].reduce((suma, cifra, i) => suma + Number(cifra) * (i % 2 ? 3 : 1), 0) %
      10)) %
  10

const suma10 = (isbn: string) =>
  [...isbn].reduce(
    (suma, cifra, i) => suma + (cifra === 'X' ? 10 : Number(cifra)) * (10 - i),
    0,
  )

/**
 * El ISBN de 13 números que está bajo el código de barras de la contratapa. Acepta
 * guiones y el de 10 cifras de los libros antiguos. Null si no es un ISBN o tiene un
 * número equivocado.
 */
export function leerIsbn(texto: string): string | null {
  const isbn = texto.toUpperCase().replace(/[^0-9X]/g, '')
  if (/^97[89]\d{10}$/.test(isbn))
    return digitoFinal13(isbn.slice(0, 12)) === Number(isbn[12]) ? isbn : null
  if (/^\d{9}[\dX]$/.test(isbn) && suma10(isbn) % 11 === 0) {
    const doce = `978${isbn.slice(0, 9)}`
    return `${doce}${digitoFinal13(doce)}`
  }
  return null
}
