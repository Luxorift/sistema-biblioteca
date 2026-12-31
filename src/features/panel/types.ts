import type { MaterialEncontrado } from '@/features/buscar-materiales/types'
import type { PrestamoHistorico } from '@/features/prestamos'
import type { Reserva } from '@/features/reservas/types'
import type { Periodo } from './periodos'

export interface DatosPanel {
  /** Sin los anulados. */
  prestamos: PrestamoHistorico[]
  materiales: MaterialEncontrado[]
  reservas: Reserva[]
  hoy: string
}

export interface DatosPeriodo extends DatosPanel {
  periodo: Periodo
}
