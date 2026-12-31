import { supabase } from '@/lib/supabase'
import type { Reserva } from './types'

interface FilaReserva {
  id: number
  creada_en: string
  material_id: number
  titulo: string
  turno: number
  copias_disponibles: string[]
  persona_id: number
  codigo: string
  nombres: string
  apellido_paterno: string
  apellido_materno: string | null
  dni: string
  tipo_persona: string
  grado: number | null
  seccion: string | null
  celular: string | null
}

export async function obtenerReservas(): Promise<Reserva[]> {
  const { data, error } = await supabase.rpc('reservas_pendientes')
  if (error) throw error
  return (data as FilaReserva[]).map((fila) => ({
    id: fila.id,
    creadaEn: fila.creada_en,
    materialId: fila.material_id,
    titulo: fila.titulo,
    turno: fila.turno,
    lista: fila.turno <= fila.copias_disponibles.length,
    persona: {
      id: fila.persona_id,
      codigo: fila.codigo,
      nombres: fila.nombres,
      apellidoPaterno: fila.apellido_paterno,
      apellidoMaterno: fila.apellido_materno,
      dni: fila.dni,
      tipoPersona: fila.tipo_persona,
      grado: fila.grado,
      seccion: fila.seccion,
      celular: fila.celular,
      // La base solo entrega las reservas de personas activas.
      activo: true,
    },
  }))
}

/** La base explica por qué no se puede reservar: ese mensaje se muestra tal cual. */
export class ErrorReserva extends Error {}

const REGLA_DE_LA_BASE = 'BL001'

export async function reservarMaterial({
  materialId,
  personaId,
}: {
  materialId: number
  personaId: number
}): Promise<void> {
  const { error } = await supabase.rpc('reservar_material', {
    p_material_id: materialId,
    p_persona_id: personaId,
  })
  if (error?.code === REGLA_DE_LA_BASE) throw new ErrorReserva(error.message)
  if (error) throw error
}

export async function cancelarReserva(reservaId: number): Promise<void> {
  const { error } = await supabase.rpc('cancelar_reserva', { p_reserva_id: reservaId })
  if (error) throw error
}
