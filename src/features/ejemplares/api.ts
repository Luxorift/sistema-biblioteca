import { fechaBiblioteca } from '@/lib/fechas'
import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type {
  CopiaConsultada,
  DatosActualizarEjemplar,
  EjemplarDetallado,
  EstadoEjemplar,
  PrestamoActivoResumen,
} from './types'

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
  observaciones: string | null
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
interface FilaPrestamo {
  id: number
  ejemplar_id: number
  persona_id: number
  fecha_prestamo: string
  fecha_limite: string | null
}
interface FilaPersona {
  id: number
  tipo_persona_id: number
  nombres: string
  apellido_paterno: string
  apellido_materno: string | null
  dni: string
}

function nombreCompleto(persona: FilaPersona): string {
  const apellidos = [persona.apellido_paterno, persona.apellido_materno]
  return `${apellidos.filter(Boolean).join(' ')}, ${persona.nombres}`
}

export class ErrorEjemplarPrestadoNoDirecto extends Error {
  constructor() {
    super('EJEMPLAR_PRESTADO_REQUIERE_DEVOLUCION')
    this.name = 'ErrorEjemplarPrestadoNoDirecto'
  }
}

export async function obtenerEjemplaresDetallados(): Promise<EjemplarDetallado[]> {
  const [
    ejemplaresRes,
    materialesRes,
    ubicacionesRes,
    tiposRes,
    relacionesRes,
    autoresRes,
    prestamosRes,
    personasRes,
    tiposPersonaRes,
  ] = await Promise.all([
    traerTodo<FilaEjemplar>((desde, hasta) =>
      supabase
        .from('ejemplares')
        .select('id, codigo, material_id, ubicacion_id, estado, observaciones', {
          count: 'exact',
        })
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
    traerTodo<FilaPrestamo>((desde, hasta) =>
      supabase
        .from('prestamos')
        .select('id, ejemplar_id, persona_id, fecha_prestamo, fecha_limite', {
          count: 'exact',
        })
        .is('fecha_devolucion', null)
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo<FilaPersona>((desde, hasta) =>
      supabase
        .from('personas')
        .select('id, tipo_persona_id, nombres, apellido_paterno, apellido_materno, dni', {
          count: 'exact',
        })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo<FilaNombre>((desde, hasta) =>
      supabase
        .from('tipos_persona')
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
  const tiposPersonaPorId = new Map(tiposPersonaRes.map((tp) => [tp.id, tp.nombre]))

  const personasPorId = new Map(
    personasRes.map((p) => [
      p.id,
      {
        nombreCompleto: nombreCompleto(p),
        dni: p.dni,
        tipo: tiposPersonaPorId.get(p.tipo_persona_id) ?? 'Sin tipo',
      },
    ]),
  )

  const prestamoActivoPorEjemplar = new Map<number, PrestamoActivoResumen>()
  for (const pr of prestamosRes) {
    const persona = personasPorId.get(pr.persona_id)
    if (persona) {
      prestamoActivoPorEjemplar.set(pr.ejemplar_id, {
        prestamoId: pr.id,
        persona: persona.nombreCompleto,
        dni: persona.dni,
        tipoPersona: persona.tipo,
        fechaPrestamo: fechaBiblioteca(pr.fecha_prestamo),
        fechaLimite: pr.fecha_limite,
      })
    }
  }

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

  return ejemplaresRes.flatMap((fila) => {
    const mat = materialesPorId.get(fila.material_id)
    if (!mat) return []
    return [
      {
        id: fila.id,
        codigo: fila.codigo,
        materialId: fila.material_id,
        titulo: mat.titulo,
        autores: mat.autores,
        tipoMaterial: mat.tipo,
        ubicacionId: fila.ubicacion_id,
        ubicacion: fila.ubicacion_id
          ? (ubicacionesPorId.get(fila.ubicacion_id) ?? null)
          : null,
        estado: fila.estado as EstadoEjemplar,
        observaciones: fila.observaciones,
        prestamoActivo: prestamoActivoPorEjemplar.get(fila.id) ?? null,
      },
    ]
  })
}

async function buscarPorId<Fila>(tabla: string, columnas: string, id: number) {
  const { data, error } = await supabase
    .from(tabla)
    .select(columnas)
    .eq('id', id)
    .single()
  if (error) throw error
  return data as Fila
}

async function obtenerPrestamoActivo(
  ejemplarId: number,
): Promise<PrestamoActivoResumen | null> {
  const { data, error } = await supabase
    .from('prestamos')
    .select('id, ejemplar_id, persona_id, fecha_prestamo, fecha_limite')
    .eq('ejemplar_id', ejemplarId)
    .is('fecha_devolucion', null)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const prestamo = data as FilaPrestamo
  const persona = await buscarPorId<FilaPersona>(
    'personas',
    'id, tipo_persona_id, nombres, apellido_paterno, apellido_materno, dni',
    prestamo.persona_id,
  )
  const tipo = await buscarPorId<FilaNombre>(
    'tipos_persona',
    'id, nombre',
    persona.tipo_persona_id,
  )
  return {
    prestamoId: prestamo.id,
    persona: nombreCompleto(persona),
    dni: persona.dni,
    tipoPersona: tipo.nombre,
    fechaPrestamo: fechaBiblioteca(prestamo.fecha_prestamo),
    fechaLimite: prestamo.fecha_limite,
  }
}

// Consulta una sola copia por el código de su etiqueta. Null si el código no existe.
export async function consultarCopia(codigo: string): Promise<CopiaConsultada | null> {
  const { data, error } = await supabase
    .from('ejemplares')
    .select('id, codigo, material_id, ubicacion_id, estado, observaciones')
    .eq('codigo', codigo)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const fila = data as FilaEjemplar
  const [material, ubicacion, prestamoActivo] = await Promise.all([
    buscarPorId<{ titulo: string }>('materiales', 'titulo', fila.material_id),
    fila.ubicacion_id
      ? buscarPorId<FilaUbicacion>('ubicaciones', 'id, estante, nivel', fila.ubicacion_id)
      : null,
    obtenerPrestamoActivo(fila.id),
  ])
  return {
    id: fila.id,
    codigo: fila.codigo,
    titulo: material.titulo,
    ubicacion: ubicacion && `Estante ${ubicacion.estante}, Nivel ${ubicacion.nivel}`,
    estado: fila.estado as EstadoEjemplar,
    observaciones: fila.observaciones,
    prestamoActivo,
  }
}

export async function actualizarEstadoEjemplar(
  ejemplarId: number,
  datos: DatosActualizarEjemplar,
): Promise<void> {
  // Comprobar si el ejemplar está actualmente prestado
  const { data: actual, error: errorActual } = await supabase
    .from('ejemplares')
    .select('estado')
    .eq('id', ejemplarId)
    .single()
  if (errorActual) throw errorActual

  if (
    (actual.estado === 'prestado' && datos.estado !== 'prestado') ||
    (actual.estado !== 'prestado' && datos.estado === 'prestado')
  ) {
    throw new ErrorEjemplarPrestadoNoDirecto()
  }

  const { error } = await supabase
    .from('ejemplares')
    .update({
      estado: datos.estado,
      ubicacion_id: datos.ubicacionId,
      observaciones: datos.observaciones.trim() || null,
    })
    .eq('id', ejemplarId)

  if (error) throw error
}
