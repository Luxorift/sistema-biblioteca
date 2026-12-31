import type { Tono } from '@/components/ui/estilos'
import { Insignia } from '@/components/ui/Insignia'
import type { PrestamoHistorico } from '../types'

interface Props {
  prestamo: PrestamoHistorico
}

type EstadoPrestamo = 'pendiente' | 'devuelto' | 'devueltoTarde' | 'atrasado' | 'anulado'

const estados: Record<EstadoPrestamo, { texto: string; tono: Tono }> = {
  pendiente: { texto: 'Pendiente', tono: 'info' },
  devuelto: { texto: 'Devuelto', tono: 'exito' },
  devueltoTarde: { texto: 'Devuelto con atraso', tono: 'aviso' },
  atrasado: { texto: 'Atrasado', tono: 'peligro' },
  anulado: { texto: 'Anulado', tono: 'neutro' },
}

function resolverEstado(prestamo: PrestamoHistorico): EstadoPrestamo {
  if (prestamo.anulado) return 'anulado'
  if (prestamo.fechaDevolucion)
    return prestamo.estaAtrasado ? 'devueltoTarde' : 'devuelto'
  return prestamo.estaAtrasado ? 'atrasado' : 'pendiente'
}

export function EstadoPrestamoBadge({ prestamo }: Props) {
  const { texto, tono } = estados[resolverEstado(prestamo)]
  return <Insignia tono={tono}>{texto}</Insignia>
}
