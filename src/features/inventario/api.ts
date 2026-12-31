import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type { Inventario, LecturaInventario } from './types'

/** El inventario en curso o, si no hay, el último que se terminó. */
export async function obtenerUltimoInventario(): Promise<Inventario | null> {
  const { data, error } = await supabase
    .from('inventarios')
    .select('id, iniciado_en, cerrado_en')
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const lecturas = await traerTodo<{ ejemplar_id: number; ubicacion_id: number }>(
    (desde, hasta) =>
      supabase
        .from('inventario_lecturas')
        .select('ejemplar_id, ubicacion_id', { count: 'exact' })
        .eq('inventario_id', data.id)
        .order('ejemplar_id')
        .range(desde, hasta),
  )
  return {
    id: data.id,
    iniciadoEn: data.iniciado_en,
    cerradoEn: data.cerrado_en,
    lecturas: lecturas.map((fila) => ({
      ejemplarId: fila.ejemplar_id,
      ubicacionId: fila.ubicacion_id,
    })),
  }
}

export async function iniciarInventario(): Promise<void> {
  const { error } = await supabase.from('inventarios').insert({})
  if (error) throw error
}

export async function registrarLectura(
  inventarioId: number,
  { ejemplarId, ubicacionId }: LecturaInventario,
): Promise<void> {
  const { error } = await supabase.rpc('registrar_lectura', {
    p_inventario_id: inventarioId,
    p_ejemplar_id: ejemplarId,
    p_ubicacion_id: ubicacionId,
  })
  if (error) throw error
}

export async function terminarInventario(inventarioId: number): Promise<void> {
  const { error } = await supabase.rpc('terminar_inventario', {
    p_inventario_id: inventarioId,
  })
  if (error) throw error
}
