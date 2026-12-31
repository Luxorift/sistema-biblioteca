import type { Tono } from '@/components/ui/estilos'
import { Insignia } from '@/components/ui/Insignia'
import type { EstadoEjemplar } from '../types'

const estados: Record<EstadoEjemplar, { texto: string; tono: Tono }> = {
  disponible: { texto: 'Disponible', tono: 'exito' },
  prestado: { texto: 'Prestado', tono: 'info' },
  en_reparacion: { texto: 'En reparación', tono: 'aviso' },
  perdido: { texto: 'Perdido', tono: 'peligro' },
  baja: { texto: 'De baja', tono: 'neutro' },
}

export function EstadoBadge({ estado }: { estado: EstadoEjemplar }) {
  const { texto, tono } = estados[estado]
  return <Insignia tono={tono}>{texto}</Insignia>
}
