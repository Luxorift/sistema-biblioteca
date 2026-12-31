import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type {
  DatosMaterial,
  EjemplarCreado,
  MaterialSimilar,
  ResultadoRegistro,
} from './types'

export async function buscarSimilares(titulo: string): Promise<MaterialSimilar[]> {
  const { data, error } = await supabase.rpc('buscar_similares', {
    p_titulo: titulo,
    p_umbral: 0.45,
  })
  if (error) throw error
  const similares = (data ?? []) as Omit<MaterialSimilar, 'copias'>[]
  if (!similares.length) return []
  const ids = similares.map(({ id }) => id)
  const ejemplares = await traerTodo<{ material_id: number }>((desde, hasta) =>
    supabase
      .from('ejemplares')
      .select('material_id', { count: 'exact' })
      .in('material_id', ids)
      .order('id')
      .range(desde, hasta),
  )
  const copiasPorMaterial = new Map<number, number>()
  for (const ejemplar of ejemplares)
    copiasPorMaterial.set(
      ejemplar.material_id,
      (copiasPorMaterial.get(ejemplar.material_id) ?? 0) + 1,
    )
  return similares.map((material) => ({
    ...material,
    copias: copiasPorMaterial.get(material.id) ?? 0,
  }))
}
/** Una ficha ya registrada con ese ISBN: entonces solo hay que agregar copias. */
export async function buscarFichaPorIsbn(
  isbn: string,
): Promise<{ id: number; titulo: string } | null> {
  const { data, error } = await supabase
    .from('materiales')
    .select('id, titulo')
    .eq('isbn', isbn)
    .order('id')
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}
export async function registrarMaterial(
  datos: DatosMaterial,
): Promise<ResultadoRegistro> {
  const { data, error } = await supabase.rpc('registrar_material', {
    p_titulo: datos.titulo,
    p_tipo_material_id: datos.tipoMaterialId,
    p_categoria_id: datos.categoriaId,
    p_editorial: datos.editorial || null,
    p_anio: datos.anio,
    p_autores: datos.autores,
    p_isbn: datos.isbn || null,
  })
  if (error) throw error
  const resultado = (data as { material_id: number; ya_existia: boolean }[] | null)?.[0]
  if (!resultado) throw new Error('No se recibió la confirmación del material.')
  return { materialId: resultado.material_id, yaExistia: resultado.ya_existia }
}
export async function agregarEjemplares(
  materialId: number,
  ubicacionesIds: number[],
): Promise<EjemplarCreado[]> {
  const { data, error } = await supabase.rpc('agregar_ejemplares_distribuidos', {
    p_material_id: materialId,
    p_ubicaciones: ubicacionesIds,
  })
  if (error) throw error
  return (data ?? []) as EjemplarCreado[]
}
