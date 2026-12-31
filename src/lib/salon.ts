import { normalizarTexto } from './texto'

// El grado es un solo número, igual que en la base: 1 a 6 es primaria y 7 a 11 es
// 1.° a 5.° de secundaria. Pasar de grado es sumar uno.
export type Nivel = 'primaria' | 'secundaria'

export const ULTIMO_DE_PRIMARIA = 6
export const ULTIMO_GRADO = 11
export const grados = Array.from({ length: ULTIMO_GRADO }, (_, indice) => indice + 1)

function partes(grado: number) {
  return grado <= ULTIMO_DE_PRIMARIA
    ? { numero: grado, nivel: 'primaria' }
    : { numero: grado - ULTIMO_DE_PRIMARIA, nivel: 'secundaria' }
}

export function nombreGrado(grado: number): string {
  const { numero, nivel } = partes(grado)
  return `${numero}.° de ${nivel}`
}

/** "3.° B de secundaria". Vacío para quien no está en un salón. */
export function nombreSalon(grado: number | null, seccion: string | null): string {
  if (!grado) return ''
  const { numero, nivel } = partes(grado)
  return `${numero}.°${seccion ? ` ${seccion}` : ''} de ${nivel}`
}

const ordinales: Record<string, number> = {
  primero: 1,
  primer: 1,
  segundo: 2,
  tercero: 3,
  tercer: 3,
  cuarto: 4,
  quinto: 5,
  sexto: 6,
}
const niveles: Record<string, Nivel> = {
  primaria: 'primaria',
  prim: 'primaria',
  secundaria: 'secundaria',
  sec: 'secundaria',
}
const sinValor = new Set(['de', 'grado', 'ano', 'seccion', 'ro', 'er', 'do', 'to', 'o'])

/**
 * Entiende cómo escribe cada colegio el salón: "3", "3° B", "3ro sec.", "Tercero de
 * secundaria". Devuelve null si no se sabe qué grado es.
 */
export function leerSalon(
  texto: string,
  nivelPorDefecto: Nivel | '' = '',
): { grado: number; seccion: string } | null {
  let numero = 0
  let nivel: Nivel | '' = ''
  const resto: string[] = []
  // "3b" y "3ro" se separan en número y letras.
  for (const palabra of normalizarTexto(texto).match(/\d+|[a-z]+/g) ?? []) {
    const valor = ordinales[palabra] ?? Number(palabra)
    if (!numero && valor) numero = valor
    else if (niveles[palabra]) nivel = niveles[palabra]
    else if (!sinValor.has(palabra)) resto.push(palabra)
  }
  // Solo primaria tiene sexto grado.
  nivel ||= numero === ULTIMO_DE_PRIMARIA ? 'primaria' : nivelPorDefecto
  if (!nivel || resto.length > 1) return null
  const ultimo =
    nivel === 'primaria' ? ULTIMO_DE_PRIMARIA : ULTIMO_GRADO - ULTIMO_DE_PRIMARIA
  if (numero < 1 || numero > ultimo) return null
  return {
    grado: nivel === 'primaria' ? numero : numero + ULTIMO_DE_PRIMARIA,
    seccion: (resto[0] ?? '').toUpperCase(),
  }
}
