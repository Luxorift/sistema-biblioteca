import { fechaBiblioteca } from '@/lib/fechas'
import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type { DevolucionConfirmada, PrestamoPendiente } from './types'

export async function obtenerPrestamosPendientes(): Promise<PrestamoPendiente[]> {
  const [prestamos, ejemplares, materiales, personas, tipos] = await Promise.all([
    traerTodo((desde, hasta) =>
      supabase
        .from('prestamos')
        .select('id, ejemplar_id, persona_id, fecha_prestamo, fecha_limite', {
          count: 'exact',
        })
        .is('fecha_devolucion', null)
        .order('fecha_prestamo')
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo((desde, hasta) =>
      supabase
        .from('ejemplares')
        .select('id, codigo, material_id', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo((desde, hasta) =>
      supabase
        .from('materiales')
        .select('id, titulo', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo((desde, hasta) =>
      supabase
        .from('personas')
        .select('id, tipo_persona_id, nombres, apellido_paterno, apellido_materno, dni', {
          count: 'exact',
        })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo((desde, hasta) =>
      supabase
        .from('tipos_persona')
        .select('id, nombre', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
  ])
  const ejemplarPorId = new Map(
    (ejemplares as { id: number; codigo: string; material_id: number }[]).map((fila) => [
      fila.id,
      fila,
    ]),
  )
  const tituloPorId = new Map(
    (materiales as { id: number; titulo: string }[]).map((fila) => [
      fila.id,
      fila.titulo,
    ]),
  )
  const personaPorId = new Map(
    (
      personas as {
        id: number
        tipo_persona_id: number
        nombres: string
        apellido_paterno: string
        apellido_materno: string | null
        dni: string
      }[]
    ).map((fila) => [fila.id, fila]),
  )
  const tipoPorId = new Map(
    (tipos as { id: number; nombre: string }[]).map((fila) => [fila.id, fila.nombre]),
  )
  return (
    prestamos as {
      id: number
      ejemplar_id: number
      persona_id: number
      fecha_prestamo: string
      fecha_limite: string | null
    }[]
  ).flatMap((fila) => {
    const ejemplar = ejemplarPorId.get(fila.ejemplar_id)
    const persona = personaPorId.get(fila.persona_id)
    if (!ejemplar || !persona) return []
    return [
      {
        id: fila.id,
        materialId: ejemplar.material_id,
        codigo: ejemplar.codigo,
        titulo: tituloPorId.get(ejemplar.material_id) ?? 'Material sin título',
        persona:
          `${persona.apellido_paterno} ${persona.apellido_materno ?? ''}, ${persona.nombres}`.replace(
            /\s+,/,
            ',',
          ),
        dni: persona.dni,
        tipoPersona: tipoPorId.get(persona.tipo_persona_id) ?? 'Sin tipo',
        fechaPrestamo: fechaBiblioteca(fila.fecha_prestamo),
        fechaLimite: fila.fecha_limite,
      },
    ]
  })
}

export async function registrarDevolucion(
  prestamo: PrestamoPendiente,
  fechaDevolucion: string,
): Promise<DevolucionConfirmada> {
  const { error } = await supabase.rpc('devolver_prestamo', {
    p_prestamo_id: prestamo.id,
    p_fecha: fechaDevolucion,
  })
  if (error) throw error
  return {
    materialId: prestamo.materialId,
    codigo: prestamo.codigo,
    titulo: prestamo.titulo,
    persona: prestamo.persona,
    fechaDevolucion,
  }
}

export async function renovarPrestamo(
  prestamoId: number,
  fechaLimite: string,
): Promise<void> {
  const { error } = await supabase.rpc('renovar_prestamo', {
    p_prestamo_id: prestamoId,
    p_fecha_limite: fechaLimite,
  })
  if (error) throw error
}
