import type { FilaBarra, Parte } from '@/components/graficos'
import type { MaterialEncontrado } from '@/features/buscar-materiales/types'
import type { PrestamoHistorico } from '@/features/prestamos'
import type { Moroso } from '@/features/reportes/calcularReportes'
import type { Reserva } from '@/features/reservas/types'
import { diasEntreFechas, sumarDias } from '@/lib/fechas'
import { nombreGrado, nombreSalon } from '@/lib/salon'
import { nombresDeMeses, type Rango } from './periodos'

const SIN_AREA = 'Sin área'
const DIAS_POR_VENCER = 7
const DIAS_MUCHO_TIEMPO = 30

/** Los anulados se registraron por error: ningún gráfico los cuenta. */
export const prestamosValidos = (prestamos: PrestamoHistorico[]) =>
  prestamos.filter(({ anulado }) => !anulado)

export const enRango = (prestamos: PrestamoHistorico[], { desde, hasta }: Rango) =>
  prestamos.filter(
    ({ fechaPrestamo }) => fechaPrestamo >= desde && fechaPrestamo <= hasta,
  )

/** Cuenta por nombre, de mayor a menor. */
function contar<Fila>(filas: Fila[], nombreDe: (fila: Fila) => string): FilaBarra[] {
  const cuenta = new Map<string, number>()
  for (const fila of filas) {
    const nombre = nombreDe(fila)
    cuenta.set(nombre, (cuenta.get(nombre) ?? 0) + 1)
  }
  return [...cuenta]
    .map(([nombre, valor]) => ({ id: nombre, nombre, valor }))
    .sort((a, b) => b.valor - a.valor || a.nombre.localeCompare(b.nombre, 'es'))
}

/** Los primeros y, juntos al final, todos los demás. */
export function conOtros(filas: FilaBarra[], maximo: number): FilaBarra[] {
  if (filas.length <= maximo) return filas
  const resto = filas.slice(maximo - 1)
  return [
    ...filas.slice(0, maximo - 1),
    {
      id: 'otros',
      nombre: `Otros (${resto.length})`,
      valor: resto.reduce((suma, { valor }) => suma + valor, 0),
    },
  ]
}

// ─── Situación de hoy ────────────────────────────────────────────────────────

export interface Situacion {
  prestados: number
  atrasados: number
  /** Atrasados desde hace más de un mes: los que más riesgo tienen de perderse. */
  muyAtrasados: number
  porVencer: number
  /** Prestados hace más de un mes sin fecha límite: nadie los reclama. */
  olvidados: number
  reservasListas: number
}

export function calcularSituacion(
  prestamos: PrestamoHistorico[],
  reservas: Reserva[],
  hoy: string,
): Situacion {
  const abiertos = prestamos.filter(({ fechaDevolucion }) => !fechaDevolucion)
  const atrasados = abiertos.filter(({ estaAtrasado }) => estaAtrasado)
  const semana = sumarDias(hoy, DIAS_POR_VENCER)
  return {
    prestados: abiertos.length,
    atrasados: atrasados.length,
    muyAtrasados: atrasados.filter(({ diasAtraso }) => diasAtraso > DIAS_MUCHO_TIEMPO)
      .length,
    porVencer: abiertos.filter(
      ({ fechaLimite }) => fechaLimite && fechaLimite >= hoy && fechaLimite <= semana,
    ).length,
    olvidados: abiertos.filter(
      ({ fechaLimite, fechaPrestamo }) =>
        !fechaLimite && diasEntreFechas(fechaPrestamo, hoy) > DIAS_MUCHO_TIEMPO,
    ).length,
    reservasListas: reservas.filter(({ lista }) => lista).length,
  }
}

const copiasDe = (materiales: MaterialEncontrado[]) =>
  materiales.flatMap(({ copias }) => copias)

export function estadoDeLasCopias(materiales: MaterialEncontrado[]): Parte[] {
  const copias = copiasDe(materiales)
  const con = (buscado: string) =>
    copias.filter(({ estado }) => estado === buscado).length
  return [
    { nombre: 'En la biblioteca', valor: con('disponible'), color: 'verde' },
    { nombre: 'Prestadas', valor: con('prestado'), color: 'azul' },
    { nombre: 'En reparación', valor: con('en_reparacion'), color: 'ambar' },
    { nombre: 'Perdidas', valor: con('perdido'), color: 'rojo' },
  ]
}

export const copiasSinUbicacion = (materiales: MaterialEncontrado[]) =>
  copiasDe(materiales).filter(({ ubicacion }) => !ubicacion).length

// ─── Préstamos de un periodo ─────────────────────────────────────────────────

export interface ResumenPrestamos {
  prestamos: number
  personas: number
  /** De lo ya devuelto que tenía fecha límite; null si no hay nada que medir. */
  porcentajeATiempo: number | null
  /** Días que se quedan con un libro; null si nadie devolvió todavía. */
  diasPromedio: number | null
}

export function resumirPrestamos(prestamos: PrestamoHistorico[]): ResumenPrestamos {
  const devueltos = prestamos.flatMap(({ fechaPrestamo, fechaDevolucion }) =>
    fechaDevolucion ? [diasEntreFechas(fechaPrestamo, fechaDevolucion)] : [],
  )
  const conLimite = prestamos.filter(
    ({ fechaDevolucion, fechaLimite }) => fechaDevolucion && fechaLimite,
  )
  const aTiempo = conLimite.filter(({ estaAtrasado }) => !estaAtrasado).length
  return {
    prestamos: prestamos.length,
    personas: new Set(prestamos.map(({ personaId }) => personaId)).size,
    porcentajeATiempo: conLimite.length
      ? Math.round((aTiempo / conLimite.length) * 100)
      : null,
    diasPromedio: devueltos.length
      ? Math.round(devueltos.reduce((suma, dias) => suma + dias, 0) / devueltos.length)
      : null,
  }
}

/** Sin fecha límite no hay a tiempo ni atrasado: esos préstamos no se cuentan. */
export function comoSeDevuelve(prestamos: PrestamoHistorico[]): Parte[] {
  const con = (devuelto: boolean, atrasado: boolean) =>
    prestamos.filter(
      ({ fechaLimite, fechaDevolucion, estaAtrasado }) =>
        fechaLimite && Boolean(fechaDevolucion) === devuelto && estaAtrasado === atrasado,
    ).length
  return [
    { nombre: 'Devueltos a tiempo', valor: con(true, false), color: 'verde' },
    { nombre: 'Todavía en plazo', valor: con(false, false), color: 'azul' },
    { nombre: 'Devueltos con atraso', valor: con(true, true), color: 'ambar' },
    { nombre: 'Atrasados sin devolver', valor: con(false, true), color: 'rojo' },
  ]
}

const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const DIAS_DE_CLASE = 5

/** De lunes a viernes, y el fin de semana solo si hubo préstamos. */
export function porDiaDeLaSemana(prestamos: PrestamoHistorico[]) {
  const cuenta = dias.map(() => 0)
  for (const { fechaPrestamo } of prestamos)
    cuenta[(new Date(`${fechaPrestamo}T00:00:00Z`).getUTCDay() + 6) % 7]++
  return dias
    .map((nombre, indice) => ({
      nombre,
      corto: nombre.slice(0, 3),
      valor: cuenta[indice],
    }))
    .filter(({ valor }, indice) => indice < DIAS_DE_CLASE || valor > 0)
}

const lector = ({ grado, tipoPersona }: PrestamoHistorico) =>
  grado ? nombreGrado(grado) : tipoPersona

/** Grados de menor a mayor y después docentes y demás personas. */
function ordenarLectores(prestamos: PrestamoHistorico[]): string[] {
  const gradoDe = new Map(
    prestamos.map((prestamo) => [lector(prestamo), prestamo.grado ?? Infinity]),
  )
  return [...gradoDe]
    .sort(([a, gradoA], [b, gradoB]) =>
      gradoA === gradoB ? a.localeCompare(b, 'es') : gradoA - gradoB,
    )
    .map(([nombre]) => nombre)
}

export function porLector(prestamos: PrestamoHistorico[]): FilaBarra[] {
  const cuenta = new Map(contar(prestamos, lector).map((fila) => [fila.nombre, fila]))
  return ordenarLectores(prestamos).map((nombre) => cuenta.get(nombre)!)
}

/** Préstamos por mes de un año y del anterior; null en los meses que no han llegado. */
export function compararAnios(prestamos: PrestamoHistorico[], hoy: string) {
  const anio = Number(hoy.slice(0, 4))
  const contarMeses = (buscado: number) => {
    const meses: (number | null)[] = nombresDeMeses.map((_, indice) =>
      buscado === anio && indice + 1 > Number(hoy.slice(5, 7)) ? null : 0,
    )
    for (const { fechaPrestamo } of prestamos) {
      const mes = Number(fechaPrestamo.slice(5, 7)) - 1
      if (Number(fechaPrestamo.slice(0, 4)) === buscado)
        meses[mes] = (meses[mes] ?? 0) + 1
    }
    return meses
  }
  const pasado = contarMeses(anio - 1)
  return {
    anio,
    este: contarMeses(anio),
    pasado,
    hayConQueComparar: pasado.some((valor) => valor),
  }
}

// ─── Libros ──────────────────────────────────────────────────────────────────

type AreaDe = (prestamo: PrestamoHistorico) => string

export function areasPorMaterial(materiales: MaterialEncontrado[]): AreaDe {
  const areas = new Map(materiales.map(({ id, categoria }) => [id, categoria]))
  return ({ materialId }) => areas.get(materialId) ?? SIN_AREA
}

export const porArea = (prestamos: PrestamoHistorico[], areaDe: AreaDe) =>
  contar(prestamos, areaDe)

/** Por material, no por título: dos ediciones se llaman igual y son fichas distintas. */
export function masPedidos(prestamos: PrestamoHistorico[], maximo: number): FilaBarra[] {
  const titulos = new Map(prestamos.map(({ materialId, titulo }) => [materialId, titulo]))
  return contar(prestamos, ({ materialId }) => String(materialId))
    .slice(0, maximo)
    .map((fila) => ({ ...fila, nombre: titulos.get(Number(fila.id)) ?? '' }))
}

/** Qué parte de los títulos de cada área salió al menos una vez. */
export function usoPorArea(
  materiales: MaterialEncontrado[],
  prestamos: PrestamoHistorico[],
): FilaBarra[] {
  const pedidos = new Set(prestamos.map(({ materialId }) => materialId))
  const areas = new Map<string, { titulos: number; pedidos: number }>()
  for (const { id, categoria } of materiales) {
    const area = areas.get(categoria ?? SIN_AREA) ?? { titulos: 0, pedidos: 0 }
    area.titulos++
    if (pedidos.has(id)) area.pedidos++
    areas.set(categoria ?? SIN_AREA, area)
  }
  return [...areas]
    .map(([nombre, area]) => ({
      id: nombre,
      nombre,
      valor: (area.pedidos / area.titulos) * 100,
      texto: `${area.pedidos} de ${area.titulos}`,
    }))
    .sort((a, b) => b.valor - a.valor || a.nombre.localeCompare(b.nombre, 'es'))
}

export function sinPedir(
  materiales: MaterialEncontrado[],
  prestamos: PrestamoHistorico[],
): MaterialEncontrado[] {
  const pedidos = new Set(prestamos.map(({ materialId }) => materialId))
  return materiales
    .filter(({ id, copias }) => copias.length > 0 && !pedidos.has(id))
    .sort(
      (a, b) =>
        b.copias.length - a.copias.length || a.titulo.localeCompare(b.titulo, 'es'),
    )
}

export interface MaterialEscaso {
  id: number
  titulo: string
  copias: number
  esperando: number
}

/** Títulos sin ninguna copia libre: conviene conseguir más, sobre todo si alguien espera. */
export function faltanCopias(
  materiales: MaterialEncontrado[],
  reservas: Reserva[],
): MaterialEscaso[] {
  const esperando = new Map<number, number>()
  for (const { lista, materialId } of reservas)
    if (!lista) esperando.set(materialId, (esperando.get(materialId) ?? 0) + 1)
  return materiales
    .filter(
      ({ id, copias }) =>
        esperando.has(id) ||
        (copias.some(({ estado }) => estado === 'prestado') &&
          !copias.some(({ estado }) => estado === 'disponible')),
    )
    .map(({ id, titulo, copias }) => ({
      id,
      titulo,
      copias: copias.length,
      esperando: esperando.get(id) ?? 0,
    }))
    .sort((a, b) => b.esperando - a.esperando || a.titulo.localeCompare(b.titulo, 'es'))
}

/** Cuántos préstamos de cada área hizo cada grado. */
export function lecturaPorGrado(
  prestamos: PrestamoHistorico[],
  areaDe: AreaDe,
  maximoAreas: number,
) {
  const columnas = porArea(prestamos, areaDe)
    .slice(0, maximoAreas)
    .map(({ nombre }) => nombre)
  const cuenta = new Map<string, number>()
  for (const prestamo of prestamos) {
    const clave = `${lector(prestamo)}|${areaDe(prestamo)}`
    cuenta.set(clave, (cuenta.get(clave) ?? 0) + 1)
  }
  return {
    columnas,
    filas: ordenarLectores(prestamos).map((nombre) => ({
      nombre,
      valores: columnas.map((area) => cuenta.get(`${nombre}|${area}`) ?? 0),
    })),
  }
}

// ─── Morosos ─────────────────────────────────────────────────────────────────

const tramos = [
  { nombre: 'De 1 a 7 días', corto: '1 a 7', hasta: 7 },
  { nombre: 'De 8 a 30 días', corto: '8 a 30', hasta: 30 },
  { nombre: 'De 31 a 90 días', corto: '31 a 90', hasta: 90 },
  { nombre: 'Más de 90 días', corto: 'Más de 90', hasta: Infinity },
]

export function porTiempoDeAtraso(morosos: Moroso[]) {
  const atrasos = morosos.flatMap(({ prestamos }) =>
    prestamos.map(({ diasAtraso }) => diasAtraso),
  )
  return tramos.map(({ nombre, corto, hasta }, indice) => ({
    nombre: `${nombre} de atraso`,
    corto,
    valor: atrasos.filter(
      (dias) => dias <= hasta && dias > (tramos[indice - 1]?.hasta ?? 0),
    ).length,
  }))
}

/** Libros atrasados por salón, o por tipo de persona para quien no tiene salón. */
export function atrasosPorSalon(morosos: Moroso[]): FilaBarra[] {
  const salones = new Set(morosos.map(({ salon }) => salon))
  return contar(
    morosos.flatMap(({ prestamos }) => prestamos),
    ({ grado, seccion, tipoPersona }) => nombreSalon(grado, seccion) || tipoPersona,
  ).map((fila) => ({
    ...fila,
    a: salones.has(fila.nombre)
      ? `/reportes?salon=${encodeURIComponent(fila.nombre)}`
      : undefined,
  }))
}

/** Solo quienes tienen más de un libro atrasado. */
export const quienesDebenVarios = (morosos: Moroso[], maximo: number): FilaBarra[] =>
  morosos
    .filter(({ prestamos }) => prestamos.length > 1)
    .map(({ personaId, persona, salon, tipoPersona, prestamos }) => ({
      id: personaId,
      nombre: `${persona} · ${salon || tipoPersona}`,
      valor: prestamos.length,
    }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, maximo)
