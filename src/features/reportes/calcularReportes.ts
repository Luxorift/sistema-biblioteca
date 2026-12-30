import type { PrestamoHistorico } from '@/features/prestamos'

export interface Moroso {
  personaId: number
  persona: string
  dni: string
  tipoPersona: string
  prestamos: PrestamoHistorico[]
}

export interface PuestoRanking {
  id: number
  nombre: string
  detalle: string
  prestamos: number
}

export interface ResumenPeriodo {
  prestamos: number
  personas: number
  materiales: PuestoRanking[]
  lectores: PuestoRanking[]
}

/** Quien todavía tiene materiales vencidos, en orden alfabético y con lo más atrasado primero. */
export function agruparMorosos(prestamos: PrestamoHistorico[]): Moroso[] {
  const porPersona = new Map<number, Moroso>()
  for (const prestamo of prestamos) {
    if (!prestamo.estaAtrasado || prestamo.fechaDevolucion) continue
    const { personaId, persona, dni, tipoPersona } = prestamo
    const moroso = porPersona.get(personaId) ?? {
      personaId,
      persona,
      dni,
      tipoPersona,
      prestamos: [],
    }
    moroso.prestamos.push(prestamo)
    porPersona.set(personaId, moroso)
  }
  for (const moroso of porPersona.values())
    moroso.prestamos.sort((a, b) => b.diasAtraso - a.diasAtraso)
  return [...porPersona.values()].sort((a, b) => a.persona.localeCompare(b.persona, 'es'))
}

function ordenarRanking(
  prestamos: PrestamoHistorico[],
  puesto: (prestamo: PrestamoHistorico) => Omit<PuestoRanking, 'prestamos'>,
): PuestoRanking[] {
  const porId = new Map<number, PuestoRanking>()
  for (const prestamo of prestamos) {
    const datos = puesto(prestamo)
    const actual = porId.get(datos.id) ?? { ...datos, prestamos: 0 }
    actual.prestamos++
    porId.set(datos.id, actual)
  }
  return [...porId.values()].sort(
    (a, b) => b.prestamos - a.prestamos || a.nombre.localeCompare(b.nombre, 'es'),
  )
}

/** Préstamos hechos entre dos fechas, ambas incluidas. Los anulados no cuentan. */
export function resumirPeriodo(
  prestamos: PrestamoHistorico[],
  desde: string,
  hasta: string,
): ResumenPeriodo {
  const delPeriodo = prestamos.filter(
    ({ anulado, fechaPrestamo }) =>
      !anulado &&
      (!desde || fechaPrestamo >= desde) &&
      (!hasta || fechaPrestamo <= hasta),
  )
  const lectores = ordenarRanking(delPeriodo, (prestamo) => ({
    id: prestamo.personaId,
    nombre: prestamo.persona,
    detalle: prestamo.tipoPersona,
  }))
  return {
    prestamos: delPeriodo.length,
    personas: lectores.length,
    materiales: ordenarRanking(delPeriodo, (prestamo) => ({
      id: prestamo.materialId,
      nombre: prestamo.titulo,
      detalle: '',
    })),
    lectores,
  }
}
