/** Colores de las marcas. Los textos nunca los usan: siempre van en tinta. */
export type ColorGrafico = 'verde' | 'azul' | 'ambar' | 'rojo' | 'gris'

export const fondoGrafico: Record<ColorGrafico, string> = {
  verde: 'bg-grafico-verde',
  azul: 'bg-grafico-azul',
  ambar: 'bg-grafico-ambar',
  rojo: 'bg-grafico-rojo',
  gris: 'bg-grafico-gris',
}
