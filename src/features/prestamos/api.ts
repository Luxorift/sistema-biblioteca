import { fechaBiblioteca, diasEntreFechas, instantePrestamo } from '@/lib/fechas'
import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import type {
  AjustesBiblioteca,
  CopiaDisponible,
  DatosPrestamo,
  MaterialPrestable,
  PersonaPrestataria,
  PrestamoConfirmado,
  PrestamoHistorico,
  ReglasPrestamo,
} from './types'

// ─── Funciones de préstamo activo ───────────────────────────────────────────

export async function obtenerMaterialesPrestables(): Promise<MaterialPrestable[]> {
  const [
    ejemplares,
    materiales,
    ubicaciones,
    tipos,
    categorias,
    editoriales,
    relaciones,
    autores,
  ] = await Promise.all([
    traerTodo((desde, hasta) =>
      supabase
        .from('ejemplares')
        .select('id, codigo, material_id, ubicacion_id, estado', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
    traerTodo((desde, hasta) =>
      supabase
        .from('materiales')
        .select(
          'id, titulo, editorial_id, anio_publicacion, tipo_material_id, categoria_id',
          { count: 'exact' },
        )
        .order('titulo')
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
        .from('material_autores')
        .select('material_id, autor_id', { count: 'exact' })
        .order('material_id')
        .order('orden')
        .order('autor_id')
        .range(desde, hasta),
    ),
    traerTodo((desde, hasta) =>
      supabase
        .from('autores')
        .select('id, nombre', { count: 'exact' })
        .order('id')
        .range(desde, hasta),
    ),
  ])
  const nombresPorId = (filas: { id: number; nombre: string }[]) =>
    new Map(filas.map((fila) => [fila.id, fila.nombre]))
  const tipoPorId = nombresPorId(tipos as { id: number; nombre: string }[])
  const categoriaPorId = nombresPorId(categorias as { id: number; nombre: string }[])
  const editorialPorId = nombresPorId(editoriales as { id: number; nombre: string }[])
  const autorPorId = nombresPorId(autores as { id: number; nombre: string }[])
  const ubicacionPorId = new Map(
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
    const autor = autorPorId.get(fila.autor_id)
    if (autor)
      autoresPorMaterial.set(fila.material_id, [
        ...(autoresPorMaterial.get(fila.material_id) ?? []),
        autor,
      ])
  }
  const copiasPorMaterial = new Map<
    number,
    { total: number; disponibles: CopiaDisponible[] }
  >()
  for (const fila of ejemplares as {
    id: number
    codigo: string
    material_id: number
    ubicacion_id: number | null
    estado: string
  }[]) {
    const actual = copiasPorMaterial.get(fila.material_id) ?? {
      total: 0,
      disponibles: [],
    }
    actual.total += 1
    if (fila.estado === 'disponible')
      actual.disponibles.push({
        id: fila.id,
        codigo: fila.codigo,
        titulo: '',
        ubicacion: fila.ubicacion_id
          ? (ubicacionPorId.get(fila.ubicacion_id) ?? null)
          : null,
      })
    copiasPorMaterial.set(fila.material_id, actual)
  }
  return (
    materiales as {
      id: number
      titulo: string
      editorial_id: number | null
      anio_publicacion: number | null
      tipo_material_id: number
      categoria_id: number | null
    }[]
  )
    .map((fila) => {
      const copias = copiasPorMaterial.get(fila.id) ?? { total: 0, disponibles: [] }
      return {
        id: fila.id,
        titulo: fila.titulo,
        editorial: fila.editorial_id
          ? (editorialPorId.get(fila.editorial_id) ?? null)
          : null,
        anio: fila.anio_publicacion,
        tipo: tipoPorId.get(fila.tipo_material_id) ?? 'Sin tipo',
        categoria: fila.categoria_id
          ? (categoriaPorId.get(fila.categoria_id) ?? null)
          : null,
        autores: autoresPorMaterial.get(fila.id) ?? [],
        copias: copias.disponibles.map((copia) => ({ ...copia, titulo: fila.titulo })),
        cantidadCopias: copias.total,
      }
    })
    .filter((material) => material.copias.length > 0)
}

export async function obtenerPersonasActivas(): Promise<PersonaPrestataria[]> {
  const [personas, tipos] = await Promise.all([
    traerTodo((desde, hasta) =>
      supabase
        .from('personas')
        .select(
          'id, codigo, tipo_persona_id, nombres, apellido_paterno, apellido_materno, dni',
          { count: 'exact' },
        )
        .eq('activo', true)
        .order('apellido_paterno')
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
  const tiposPorId = new Map(
    (tipos as { id: number; nombre: string }[]).map((fila) => [fila.id, fila.nombre]),
  )
  return (
    personas as {
      id: number
      codigo: string
      tipo_persona_id: number
      nombres: string
      apellido_paterno: string
      apellido_materno: string | null
      dni: string
    }[]
  ).map((fila) => ({
    id: fila.id,
    codigo: fila.codigo,
    nombreCompleto:
      `${fila.apellido_paterno} ${fila.apellido_materno ?? ''}, ${fila.nombres}`.replace(
        /\s+,/,
        ',',
      ),
    dni: fila.dni,
    tipo: tiposPorId.get(fila.tipo_persona_id) ?? 'Sin tipo',
  }))
}

export async function registrarPrestamo(
  datos: DatosPrestamo,
  copias: CopiaDisponible[],
  persona: PersonaPrestataria,
): Promise<PrestamoConfirmado> {
  const { error } = await supabase.from('prestamos').insert(
    copias.map((copia) => ({
      ejemplar_id: copia.id,
      persona_id: datos.personaId,
      fecha_prestamo: instantePrestamo(datos.fechaPrestamo),
      fecha_limite: datos.tieneFechaLimite ? datos.fechaLimite : null,
    })),
  )
  if (error) throw error
  return {
    codigos: copias.map((copia) => copia.codigo),
    titulo: copias[0]?.titulo ?? 'Material',
    persona: persona.nombreCompleto,
    fechaPrestamo: datos.fechaPrestamo,
    fechaLimite: datos.tieneFechaLimite ? datos.fechaLimite : null,
  }
}

// ─── Historial completo ──────────────────────────────────────────────────────

interface FilaPrestamo {
  id: number
  ejemplar_id: number
  persona_id: number
  fecha_prestamo: string
  fecha_limite: string | null
  fecha_devolucion: string | null
  anulado_en: string | null
  motivo_anulacion: string | null
}

interface FilaEjemplar {
  id: number
  codigo: string
  material_id: number
}

interface FilaMaterial {
  id: number
  titulo: string
}

interface FilaPersona {
  id: number
  nombres: string
  apellido_paterno: string
  apellido_materno: string | null
  dni: string
  tipo_persona_id: number
  grado: number | null
  seccion: string | null
  celular: string | null
}

interface FilaTipoPersona {
  id: number
  nombre: string
}

function calcularAtraso(
  fechaLimite: string | null,
  fechaDevolucion: string | null,
  hoy: Date,
): { estaAtrasado: boolean; diasAtraso: number } {
  if (!fechaLimite) return { estaAtrasado: false, diasAtraso: 0 }
  const referencia = fechaBiblioteca(fechaDevolucion ?? hoy)
  const dias = diasEntreFechas(fechaLimite, referencia)
  return {
    estaAtrasado: dias > 0,
    diasAtraso: Math.max(0, dias),
  }
}

export async function obtenerPrestamosHistoricos(): Promise<PrestamoHistorico[]> {
  // prestamos no tiene FK directa a materiales: pasa por ejemplares.
  const [resPrestamos, resEjemplares, resMateriales, resPersonas, resTipos] =
    await Promise.all([
      traerTodo((desde, hasta) =>
        supabase
          .from('prestamos')
          .select(
            'id, ejemplar_id, persona_id, fecha_prestamo, fecha_limite, fecha_devolucion, anulado_en, motivo_anulacion',
            { count: 'exact' },
          )
          .order('fecha_prestamo', { ascending: false })
          .order('id', { ascending: false })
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
          .select(
            'id, nombres, apellido_paterno, apellido_materno, dni, tipo_persona_id, grado, seccion, celular',
            { count: 'exact' },
          )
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

  const ejemplarPorId = new Map((resEjemplares as FilaEjemplar[]).map((e) => [e.id, e]))
  const materialPorId = new Map((resMateriales as FilaMaterial[]).map((m) => [m.id, m]))
  const personaPorId = new Map((resPersonas as FilaPersona[]).map((p) => [p.id, p]))
  const tipoPorId = new Map((resTipos as FilaTipoPersona[]).map((t) => [t.id, t.nombre]))

  const hoy = new Date()

  return (resPrestamos as FilaPrestamo[]).flatMap((fila) => {
    const ejemplar = ejemplarPorId.get(fila.ejemplar_id)
    const persona = personaPorId.get(fila.persona_id)
    if (!ejemplar || !persona) return []

    const anulado = Boolean(fila.anulado_en)
    const { estaAtrasado, diasAtraso } = calcularAtraso(
      anulado ? null : fila.fecha_limite,
      fila.fecha_devolucion,
      hoy,
    )

    const nombreCompleto =
      `${persona.apellido_paterno} ${persona.apellido_materno ?? ''}, ${persona.nombres}`.replace(
        /\s+,/,
        ',',
      )

    return [
      {
        id: fila.id,
        materialId: ejemplar.material_id,
        personaId: fila.persona_id,
        codigo: ejemplar.codigo,
        titulo: materialPorId.get(ejemplar.material_id)?.titulo ?? 'Material sin título',
        persona: nombreCompleto,
        dni: persona.dni,
        tipoPersona: tipoPorId.get(persona.tipo_persona_id) ?? 'Sin tipo',
        grado: persona.grado,
        seccion: persona.seccion,
        celular: persona.celular,
        fechaPrestamo: fechaBiblioteca(fila.fecha_prestamo),
        fechaLimite: fila.fecha_limite ? fila.fecha_limite.slice(0, 10) : null,
        fechaDevolucion: fila.fecha_devolucion
          ? fechaBiblioteca(fila.fecha_devolucion)
          : null,
        estaAtrasado,
        diasAtraso,
        anulado,
        motivoAnulacion: fila.motivo_anulacion,
      },
    ]
  })
}

export async function anularPrestamo(prestamoId: number, motivo: string): Promise<void> {
  const { error } = await supabase.rpc('anular_prestamo', {
    p_prestamo_id: prestamoId,
    p_motivo: motivo,
  })
  if (error) throw error
}

// ─── Reglas de préstamo ──────────────────────────────────────────────────────

export async function obtenerAjustes(): Promise<AjustesBiblioteca> {
  const { data, error } = await supabase
    .from('ajustes_prestamo')
    .select('maximo_por_persona, bloquear_atrasados, catalogo_publico')
    .single()
  if (error) throw error
  return {
    reglas: {
      maximoPorPersona: data.maximo_por_persona,
      bloquearAtrasados: data.bloquear_atrasados,
    },
    consultaPublica: data.catalogo_publico,
  }
}

async function guardarAjustes(ajustes: Record<string, unknown>): Promise<void> {
  // .single() falla si no se actualizó la fila, por ejemplo si ya no es administrador.
  const { error } = await supabase
    .from('ajustes_prestamo')
    .update(ajustes)
    .eq('id', true)
    .select('id')
    .single()
  if (error) throw error
}

export async function guardarReglasPrestamo(reglas: ReglasPrestamo): Promise<void> {
  await guardarAjustes({
    maximo_por_persona: reglas.maximoPorPersona,
    bloquear_atrasados: reglas.bloquearAtrasados,
  })
}

export async function cambiarConsultaPublica(activa: boolean): Promise<void> {
  await guardarAjustes({ catalogo_publico: activa })
}
