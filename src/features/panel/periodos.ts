import type { DatoColumna } from '@/components/graficos'
import { diasEntreFechas, sumarDias } from '@/lib/fechas'

export interface Rango {
  /** Vacío: desde el primer préstamo. */
  desde: string
  hasta: string
}

export interface Periodo extends Rango {
  /** Mismo tramo inmediatamente anterior, para saber si se presta más o menos. */
  anterior: (Rango & { nombre: string }) | null
}

export const periodos = [
  { id: '30-dias', nombre: 'Últimos 30 días' },
  { id: '3-meses', nombre: 'Últimos 3 meses' },
  { id: '12-meses', nombre: 'Últimos 12 meses' },
  { id: 'este-ano', nombre: 'Este año' },
  { id: 'ano-pasado', nombre: 'Año pasado' },
  { id: 'todo', nombre: 'Desde el inicio' },
] as const
export type IdPeriodo = (typeof periodos)[number]['id']

const anioDe = (fecha: string) => Number(fecha.slice(0, 4))

// El 29 de febrero pasa a ser 28 en un año que no es bisiesto.
function unAnioAntes(fecha: string): string {
  const anio = anioDe(fecha) - 1
  const bisiesto = new Date(Date.UTC(anio, 2, 0)).getUTCDate() === 29
  const mesDia = fecha.slice(5)
  return `${anio}-${mesDia === '02-29' && !bisiesto ? '02-28' : mesDia}`
}

function primerDiaDelMes(fecha: string, mesesAntes: number): string {
  const [anio, mes] = fecha.split('-').map(Number)
  return new Date(Date.UTC(anio, mes - 1 - mesesAntes, 1)).toISOString().slice(0, 10)
}

export function calcularPeriodo(id: IdPeriodo, hoy: string): Periodo {
  const ultimosDias = (dias: number, nombre: string): Periodo => ({
    desde: sumarDias(hoy, 1 - dias),
    hasta: hoy,
    anterior: {
      desde: sumarDias(hoy, 1 - dias * 2),
      hasta: sumarDias(hoy, -dias),
      nombre,
    },
  })
  const frenteAlAnioAnterior = (
    desde: string,
    hasta: string,
    nombre: string,
  ): Periodo => ({
    desde,
    hasta,
    anterior: { desde: unAnioAntes(desde), hasta: unAnioAntes(hasta), nombre },
  })
  const anio = anioDe(hoy)
  switch (id) {
    case '30-dias':
      return ultimosDias(30, 'los 30 días anteriores')
    case '3-meses':
      // Trece semanas completas.
      return ultimosDias(91, 'los 3 meses anteriores')
    case '12-meses':
      return frenteAlAnioAnterior(primerDiaDelMes(hoy, 11), hoy, 'un año antes')
    case 'este-ano':
      return frenteAlAnioAnterior(`${anio}-01-01`, hoy, 'el año pasado a esta fecha')
    case 'ano-pasado':
      return frenteAlAnioAnterior(
        `${anio - 1}-01-01`,
        `${anio - 1}-12-31`,
        `el ${anio - 2}`,
      )
    case 'todo':
      return { desde: '', hasta: hoy, anterior: null }
  }
}

const formatear = (opciones: Intl.DateTimeFormatOptions) => {
  const formato = new Intl.DateTimeFormat('es-PE', { ...opciones, timeZone: 'UTC' })
  return (fecha: string) => formato.format(new Date(`${fecha}T00:00:00Z`))
}
const diaLargo = formatear({ weekday: 'long', day: 'numeric', month: 'long' })
const mesLargo = formatear({ month: 'long', year: 'numeric' })
const mesCorto = formatear({ month: 'short' })
const diaMes = (fecha: string) => `${fecha.slice(8)}/${fecha.slice(5, 7)}`

export const nombresDeMeses = Array.from({ length: 12 }, (_, indice) => {
  const fecha = `2026-${String(indice + 1).padStart(2, '0')}-01`
  return { corto: mesCorto(fecha), nombre: mesLargo(fecha).split(' ')[0] }
})

const MAXIMO_POR_DIA = 31
const MAXIMO_POR_SEMANA = 120
const MAXIMO_POR_MES = 24 * 31

/** Cuenta por día, semana, mes o año según lo largo del tramo. Los vacíos cuentan cero. */
export function contarEnElTiempo(
  fechas: string[],
  { desde, hasta }: Rango,
): { cada: 'día' | 'semana' | 'mes' | 'año'; datos: DatoColumna[] } {
  const inicio =
    desde || fechas.reduce((menor, fecha) => (fecha < menor ? fecha : menor), hasta)
  const dias = diasEntreFechas(inicio, hasta) + 1
  const contar = (
    claveDe: (fecha: string) => string,
    claves: string[],
    rotulo: (clave: string) => Omit<DatoColumna, 'valor'>,
  ) => {
    const cuenta = new Map(claves.map((clave) => [clave, 0]))
    for (const fecha of fechas) {
      const clave = claveDe(fecha)
      const actual = cuenta.get(clave)
      if (actual !== undefined && fecha >= inicio && fecha <= hasta)
        cuenta.set(clave, actual + 1)
    }
    return [...cuenta].map(([clave, valor]) => ({ ...rotulo(clave), valor }))
  }
  const cadaTantosDias = (salto: number) =>
    Array.from({ length: Math.ceil(dias / salto) }, (_, indice) =>
      sumarDias(inicio, indice * salto),
    )

  if (dias <= MAXIMO_POR_DIA)
    return {
      cada: 'día',
      datos: contar(
        (fecha) => fecha,
        cadaTantosDias(1),
        (clave) => ({
          corto: diaMes(clave),
          nombre: diaLargo(clave),
        }),
      ),
    }
  if (dias <= MAXIMO_POR_SEMANA)
    return {
      cada: 'semana',
      datos: contar(
        (fecha) => sumarDias(inicio, Math.floor(diasEntreFechas(inicio, fecha) / 7) * 7),
        cadaTantosDias(7),
        (clave) => ({
          corto: diaMes(clave),
          nombre: `semana del ${diaMes(clave)} al ${diaMes(sumarDias(clave, 6))}`,
        }),
      ),
    }
  if (dias <= MAXIMO_POR_MES) {
    const meses: string[] = []
    for (
      let mes = `${inicio.slice(0, 7)}-01`;
      mes <= hasta;
      mes = primerDiaDelMes(mes, -1)
    )
      meses.push(mes)
    return {
      cada: 'mes',
      datos: contar(
        (fecha) => `${fecha.slice(0, 7)}-01`,
        meses,
        (clave) => ({
          corto: mesCorto(clave),
          nombre: mesLargo(clave),
        }),
      ),
    }
  }
  const primero = anioDe(inicio)
  return {
    cada: 'año',
    datos: contar(
      (fecha) => fecha.slice(0, 4),
      Array.from({ length: anioDe(hasta) - primero + 1 }, (_, i) => String(primero + i)),
      (clave) => ({ corto: clave, nombre: `año ${clave}` }),
    ),
  }
}
