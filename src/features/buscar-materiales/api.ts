import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type { DatosActualizarMaterial, MaterialEncontrado } from './types'

const ESTADOS_NO_ACTIVOS = new Set(['baja'])

type Catalogo = { id: number; nombre: string }
export class ErrorAjusteCopias extends Error {
  constructor(
    readonly codigo: 'prestados_bloquean' | 'disponibles_invalidos' | 'no_reducir_total',
  ) {
    super(codigo)
    this.name = 'ErrorAjusteCopias'
  }
}

export class ErrorMaterialConHistorial extends Error {}

export async function eliminarMaterial(materialId: number): Promise<void> {
  const { error } = await supabase.rpc('eliminar_material', { p_material_id: materialId })
  if (error?.message === 'material_con_historial') throw new ErrorMaterialConHistorial()
  if (error) throw error
}

export async function actualizarMaterial(
  materialId: number,
  datos: DatosActualizarMaterial,
): Promise<void> {
  const { error } = await supabase.rpc('actualizar_material_con_ubicaciones', {
    p_material_id: materialId,
    p_titulo: datos.titulo,
    p_tipo_material_id: datos.tipoMaterialId,
    p_categoria_id: datos.categoriaId,
    p_editorial: datos.editorial,
    p_anio: datos.anio,
    p_autores: datos.autores,
    p_cantidad_total: datos.cantidadCopias,
    p_cantidad_disponibles: datos.cantidadDisponibles,
    p_ubicaciones_nuevas: datos.ubicacionesNuevas,
    p_isbn: datos.isbn,
  })
  if (!error) return
  if (error.code === '23505') throw new Error('MATERIAL_DUPLICADO')
  for (const codigo of [
    'prestados_bloquean',
    'disponibles_invalidos',
    'no_reducir_total',
  ] as const) {
    if (error.message === codigo) throw new ErrorAjusteCopias(codigo)
  }
  throw error
}

export async function buscarMateriales(): Promise<MaterialEncontrado[]> {
  const materiales = await traerTodo((desde, hasta) =>
    supabase
      .from('materiales')
      .select(
        'id, titulo, anio_publicacion, isbn, tipo_material_id, categoria_id, editorial_id',
        { count: 'exact' },
      )
      .order('titulo')
      .order('id')
      .range(desde, hasta),
  )

  const [tipos, categorias, editoriales, autores, relaciones, ejemplares, ubicaciones] =
    await Promise.all([
      traerTodo((desde, hasta) =>
        supabase
          .from('tipos_material')
          .select('id, nombre', { count: 'exact' })
          .order('id')
          .range(desde, hasta),
      ),
      traerTodo((desde, hasta) =>
        supabase
          .from('categorias')
          .select('id, nombre', { count: 'exact' })
          .order('id')
          .range(desde, hasta),
      ),
      traerTodo((desde, hasta) =>
        supabase
          .from('editoriales')
          .select('id, nombre', { count: 'exact' })
          .order('id')
          .range(desde, hasta),
      ),
      traerTodo((desde, hasta) =>
        supabase
          .from('autores')
          .select('id, nombre', { count: 'exact' })
          .order('id')
          .range(desde, hasta),
      ),
      traerTodo((desde, hasta) =>
        supabase
          .from('material_autores')
          .select('material_id, autor_id', { count: 'exact' })
          .order('material_id')
          .order('orden')
          .order('autor_id')
          .range(desde, hasta),
      ),
      traerTodo((desde, hasta) =>
        supabase
          .from('ejemplares')
          .select('id, material_id, codigo, estado, ubicacion_id', { count: 'exact' })
          .order('id')
          .range(desde, hasta),
      ),
      traerTodo((desde, hasta) =>
        supabase
          .from('ubicaciones')
          .select('id, estante, nivel', { count: 'exact' })
          .order('id')
          .range(desde, hasta),
      ),
    ])
  const porId = (filas: Catalogo[]) =>
    new Map(filas.map((fila) => [fila.id, fila.nombre]))
  const tiposPorId = porId(tipos as Catalogo[])
  const categoriasPorId = porId(categorias as Catalogo[])
  const editorialesPorId = porId(editoriales as Catalogo[])
  const autoresPorId = porId(autores as Catalogo[])
  const ubicacionesPorId = new Map(
    (ubicaciones as { id: number; estante: string; nivel: number }[]).map((fila) => [
      fila.id,
      `Estante ${fila.estante}, nivel ${fila.nivel}`,
    ]),
  )
  const autoresPorMaterial = new Map<number, string[]>()
  for (const fila of relaciones as {
    material_id: number
    autor_id: number
  }[]) {
    const autor = autoresPorId.get(fila.autor_id)
    if (autor) {
      autoresPorMaterial.set(fila.material_id, [
        ...(autoresPorMaterial.get(fila.material_id) ?? []),
        autor,
      ])
    }
  }
  const copiasPorMaterial = new Map<number, MaterialEncontrado['copias']>()
  for (const fila of ejemplares as {
    id: number
    material_id: number
    codigo: string
    estado: string
    ubicacion_id: number | null
  }[]) {
    if (ESTADOS_NO_ACTIVOS.has(fila.estado)) continue
    copiasPorMaterial.set(fila.material_id, [
      ...(copiasPorMaterial.get(fila.material_id) ?? []),
      {
        id: fila.id,
        codigo: fila.codigo,
        estado: fila.estado,
        ubicacion: fila.ubicacion_id
          ? (ubicacionesPorId.get(fila.ubicacion_id) ?? null)
          : null,
      },
    ])
  }
  return (
    materiales as {
      id: number
      titulo: string
      anio_publicacion: number | null
      isbn: string | null
      tipo_material_id: number
      categoria_id: number | null
      editorial_id: number | null
    }[]
  ).map((fila) => ({
    id: fila.id,
    titulo: fila.titulo,
    tipoMaterialId: fila.tipo_material_id,
    tipo: tiposPorId.get(fila.tipo_material_id) ?? 'Sin tipo',
    categoriaId: fila.categoria_id,
    categoria: fila.categoria_id
      ? (categoriasPorId.get(fila.categoria_id) ?? null)
      : null,
    editorial: fila.editorial_id
      ? (editorialesPorId.get(fila.editorial_id) ?? null)
      : null,
    anio: fila.anio_publicacion,
    isbn: fila.isbn,
    autores: autoresPorMaterial.get(fila.id) ?? [],
    copias: copiasPorMaterial.get(fila.id) ?? [],
  }))
}
