import type { EjemplarDetallado } from '@/features/ejemplares'
import type { LecturaInventario } from './types'

export interface ResultadoInventario {
  /** Copias que debían estar en los estantes revisados. */
  esperadas: number
  enSuSitio: EjemplarDetallado[]
  /** Debían estar en un estante revisado y no se escanearon en ninguno. */
  faltan: EjemplarDetallado[]
  /** Se vieron en un estante distinto del registrado, o no tenían uno. */
  enOtroSitio: { copia: EjemplarDetallado; ubicacionId: number }[]
  /** Se vieron, pero figuran prestadas, perdidas o de baja. */
  estadoEquivocado: EjemplarDetallado[]
  /** De esos estantes, las tiene alguien: no se espera encontrarlas. */
  prestadas: EjemplarDetallado[]
}

const debeEstarEnEstante = ({ estado }: EjemplarDetallado) =>
  estado === 'disponible' || estado === 'en_reparacion'

/** Compara lo escaneado con lo registrado. Con una ubicación, solo ese estante. */
export function compararInventario(
  copias: EjemplarDetallado[],
  lecturas: LecturaInventario[],
  ubicacionId?: number,
): ResultadoInventario {
  const vistaEn = new Map(
    lecturas.map((lectura) => [lectura.ejemplarId, lectura.ubicacionId]),
  )
  const revisadas = new Set(ubicacionId ? [ubicacionId] : vistaEn.values())
  const resultado: ResultadoInventario = {
    esperadas: 0,
    enSuSitio: [],
    faltan: [],
    enOtroSitio: [],
    estadoEquivocado: [],
    prestadas: [],
  }
  for (const copia of copias) {
    const vista = vistaEn.get(copia.id)
    const esDeAqui = copia.ubicacionId !== null && revisadas.has(copia.ubicacionId)
    const seVioAqui = vista !== undefined && revisadas.has(vista)
    if (esDeAqui && debeEstarEnEstante(copia)) {
      resultado.esperadas++
      if (vista === undefined) resultado.faltan.push(copia)
    }
    if (esDeAqui && copia.estado === 'prestado' && vista === undefined)
      resultado.prestadas.push(copia)
    if (!seVioAqui) continue
    if (!debeEstarEnEstante(copia)) resultado.estadoEquivocado.push(copia)
    if (vista !== copia.ubicacionId)
      resultado.enOtroSitio.push({ copia, ubicacionId: vista })
    else if (debeEstarEnEstante(copia)) resultado.enSuSitio.push(copia)
  }
  return resultado
}
