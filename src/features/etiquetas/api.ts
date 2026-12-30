import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type { CopiaParaEtiqueta } from './types'

interface FilaNombre {
  id: number
  nombre: string
}
interface FilaEjemplar {
  id: number
  codigo: string
  material_id: number
  ubicacion_id: number | null
  estado: string
}
interface FilaMaterial {
  id: number
  titulo: string
  tipo_material_id: number
}
interface FilaUbicacion {
  id: number
  estante: string
  nivel: number
}
interface FilaAutoria {
  material_id: number
  autor_id: number
}

export async function obtenerCopiasParaEtiquetas(): Promise<CopiaParaEtiqueta[]> {
  const [
    ejemplaresRes,
    materialesRes,
    ubicacionesRes,
    tiposRes,
    relacionesRes,
    autoresRes,
  ] = await Promise.all([
    traerTodo<FilaEjemplar>((desde, hasta) =>
      supabase
        .from('ejemplares')
        .select('id, codigo, material_id, ubicacion_id, estado', { count: 'exact' })
        .neq('estado', 'baja')
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo<FilaMaterial>((desde, hasta) =>
      supabase
        .from('materiales')
        .select('id, titulo, tipo_material_id', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo<FilaUbicacion>((desde, hasta) =>
      supabase
        .from('ubicaciones')
        .select('id, estante, nivel', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo<FilaNombre>((desde, hasta) =>
      supabase
        .from('tipos_material')
        .select('id, nombre', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo<FilaAutoria>((desde, hasta) =>
      supabase
        .from('material_autores')
        .select('material_id, autor_id, orden', { count: 'exact' })
        .order('material_id')
        .order('orden')
        .order('autor_id')
        .range(desde, hasta),
    ),
    traerTodo<FilaNombre>((desde, hasta) =>
      supabase
        .from('autores')
        .select('id, nombre', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
  ])

  const tiposPorId = new Map(tiposRes.map((t) => [t.id, t.nombre]))
  const ubicacionesPorId = new Map(
    ubicacionesRes.map((u) => [u.id, `Estante ${u.estante}, Nivel ${u.nivel}`]),
  )
  const autoresPorId = new Map(autoresRes.map((a) => [a.id, a.nombre]))

  const autoresPorMaterial = new Map<number, string[]>()
  for (const rel of relacionesRes) {
    const autor = autoresPorId.get(rel.autor_id)
    if (autor) {
      const lista = autoresPorMaterial.get(rel.material_id) ?? []
      lista.push(autor)
      autoresPorMaterial.set(rel.material_id, lista)
    }
  }

  const materialesPorId = new Map(
    materialesRes.map((m) => [
      m.id,
      {
        titulo: m.titulo,
        tipo: tiposPorId.get(m.tipo_material_id) ?? 'Sin tipo',
        autores: autoresPorMaterial.get(m.id) ?? [],
      },
    ]),
  )

  return ejemplaresRes.flatMap((ejemplar) => {
    const mat = materialesPorId.get(ejemplar.material_id)
    if (!mat) return []
    return [
      {
        id: ejemplar.id,
        codigo: ejemplar.codigo,
        materialId: ejemplar.material_id,
        titulo: mat.titulo,
        autores: mat.autores,
        ubicacion: ejemplar.ubicacion_id
          ? (ubicacionesPorId.get(ejemplar.ubicacion_id) ?? null)
          : null,
        tipo: mat.tipo,
        estado: ejemplar.estado,
      },
    ]
  })
}
