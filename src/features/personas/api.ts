import { supabase } from '@/lib/supabase'
import { traerTodo } from '@/lib/traerTodo'
import {
  type AlumnosPorGrado,
  type CambioGrado,
  type ConsultaCredencial,
  type DatosActualizarPersona,
  type DatosPersona,
  type Persona,
  type ResultadoPase,
  type TipoPersona,
  PERSONAS_POR_PAGINA,
} from './types'

type FilaPersona = {
  id: number
  codigo: string
  tipo_persona_id: number
  nombres: string
  apellido_paterno: string
  apellido_materno: string | null
  dni: string
  correo: string | null
  grado: number | null
  seccion: string | null
  celular: string | null
  activo: boolean
}

const COLUMNAS_PERSONA =
  'id, codigo, tipo_persona_id, nombres, apellido_paterno, apellido_materno, dni, correo, grado, seccion, celular, activo'

function convertirPersona(
  fila: FilaPersona,
  tiposPorId: Map<number, string>,
  prestamosActivos = 0,
): Persona {
  return {
    id: fila.id,
    codigo: fila.codigo,
    tipoPersonaId: fila.tipo_persona_id,
    tipoPersona: tiposPorId.get(fila.tipo_persona_id) ?? 'Sin tipo',
    nombres: fila.nombres,
    apellidoPaterno: fila.apellido_paterno,
    apellidoMaterno: fila.apellido_materno,
    dni: fila.dni,
    correo: fila.correo,
    grado: fila.grado,
    seccion: fila.seccion,
    celular: fila.celular,
    activo: fila.activo,
    prestamosActivos,
  }
}

export async function obtenerTiposPersona(): Promise<TipoPersona[]> {
  const { data, error } = await supabase
    .from('tipos_persona')
    .select('id, nombre')
    .order('nombre')
  if (error) throw error
  return (data ?? []) as TipoPersona[]
}

export async function crearTipoPersona(nombre: string): Promise<TipoPersona> {
  const { data, error } = await supabase
    .from('tipos_persona')
    .insert({ nombre: nombre.trim() })
    .select('id, nombre')
    .single()
  if (error) throw error
  return data as TipoPersona
}

export interface FiltrosPersonas {
  buscar: string
  tipo: string
  estado: string
  correo: string
  grado: string
  seccion: string
  pagina: number
}

// El máximo de filas que entrega la base en cada consulta.
const LOTE = 100

/** Todas las que cumplen los filtros, no solo una página: para imprimir un salón entero. */
export async function obtenerTodasLasPersonas(
  filtros: Omit<FiltrosPersonas, 'pagina'>,
): Promise<Persona[]> {
  const todas: Persona[] = []
  for (let pagina = 0; ; pagina++) {
    const { personas, total } = await obtenerPersonas({ ...filtros, pagina }, LOTE)
    todas.push(...personas)
    if (!personas.length || todas.length >= total) return todas
  }
}

export async function obtenerPersonas(
  filtros: FiltrosPersonas,
  tamano = PERSONAS_POR_PAGINA,
): Promise<{ personas: Persona[]; total: number }> {
  const { data, error } = await supabase.rpc('buscar_personas', {
    p_buscar: filtros.buscar.trim(),
    p_tipo: filtros.tipo ? Number(filtros.tipo) : null,
    p_activo: filtros.estado ? filtros.estado === 'activo' : null,
    p_correo: filtros.correo ? filtros.correo === 'con-correo' : null,
    p_pagina: filtros.pagina,
    p_tamano: tamano,
    p_grado: filtros.grado ? Number(filtros.grado) : null,
    p_seccion: filtros.seccion,
  })
  if (error) throw error
  const resultado = data as {
    total: number
    personas: (FilaPersona & { tipo_persona: string; prestamos_activos: number })[]
  }
  return {
    total: resultado.total,
    personas: resultado.personas.map((fila) =>
      convertirPersona(
        fila,
        new Map([[fila.tipo_persona_id, fila.tipo_persona]]),
        fila.prestamos_activos,
      ),
    ),
  }
}

// Lo que se guarda al registrar y al editar.
function filaDe(datos: DatosPersona) {
  return {
    tipo_persona_id: datos.tipoPersonaId,
    nombres: datos.nombres.trim(),
    apellido_paterno: datos.apellidoPaterno.trim(),
    apellido_materno: datos.apellidoMaterno.trim() || null,
    dni: datos.dni.trim(),
    correo: datos.correo.trim() || null,
    grado: datos.grado,
    // Una sección sin grado no indica ningún salón.
    seccion: (datos.grado && datos.seccion) || null,
    celular: datos.celular || null,
  }
}

export async function crearPersona(datos: DatosPersona): Promise<Persona> {
  const { data, error } = await supabase
    .from('personas')
    .insert(filaDe(datos))
    .select(COLUMNAS_PERSONA)
    .single()
  if (error) throw error
  const { data: tipo, error: errorTipo } = await supabase
    .from('tipos_persona')
    .select('id, nombre')
    .eq('id', datos.tipoPersonaId)
    .single()
  if (errorTipo) throw errorTipo

  return convertirPersona(data as FilaPersona, new Map([[tipo.id, tipo.nombre]]), 0)
}

export class ErrorPersonaConPrestamosActivos extends Error {
  constructor(readonly prestamosPendientes: number) {
    super('PERSONA_CON_PRESTAMOS_ACTIVOS')
    this.name = 'ErrorPersonaConPrestamosActivos'
  }
}

export class ErrorDniRepetido extends Error {}
export class ErrorPersonaConHistorial extends Error {}

const DUPLICADO = '23505'
const EN_USO = '23503'

export async function eliminarPersona(personaId: number): Promise<void> {
  const { error } = await supabase.from('personas').delete().eq('id', personaId)
  if (error?.code === EN_USO) throw new ErrorPersonaConHistorial()
  if (error) throw error
}

export async function actualizarPersona(
  personaId: number,
  datos: DatosActualizarPersona,
): Promise<Persona> {
  // Regla de seguridad y consistencia: si se intenta desactivar, verificar préstamos abiertos
  if (!datos.activo) {
    const { count, error: errorPrestamos } = await supabase
      .from('prestamos')
      .select('id', { count: 'exact', head: true })
      .eq('persona_id', personaId)
      .is('fecha_devolucion', null)
    if (errorPrestamos) throw errorPrestamos
    if ((count ?? 0) > 0) {
      throw new ErrorPersonaConPrestamosActivos(count ?? 0)
    }
  }

  const { data, error } = await supabase
    .from('personas')
    .update({ ...filaDe(datos), activo: datos.activo })
    .eq('id', personaId)
    .select(COLUMNAS_PERSONA)
    .single()
  if (error?.code === DUPLICADO) throw new ErrorDniRepetido()
  if (error) throw error

  const [tipoConsulta, prestamosConsulta] = await Promise.all([
    supabase
      .from('tipos_persona')
      .select('id, nombre')
      .eq('id', datos.tipoPersonaId)
      .single(),
    supabase
      .from('prestamos')
      .select('id', { count: 'exact', head: true })
      .eq('persona_id', personaId)
      .is('fecha_devolucion', null),
  ])
  if (tipoConsulta.error) throw tipoConsulta.error

  return convertirPersona(
    data as FilaPersona,
    new Map([[tipoConsulta.data.id, tipoConsulta.data.nombre]]),
    prestamosConsulta.count ?? 0,
  )
}

export async function obtenerAlumnosPorGrado(): Promise<AlumnosPorGrado> {
  const [alumnos, pase] = await Promise.all([
    traerTodo((desde, hasta) =>
      supabase
        .from('personas')
        .select('id, grado', { count: 'exact' })
        .eq('activo', true)
        .not('grado', 'is', null)
        .order('id')
        .range(desde, hasta),
    ),
    supabase
      .from('pases_grado')
      .select('hecho_en')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])
  if (pase.error) throw pase.error
  const porGrado = new Map<number, number>()
  for (const { grado } of alumnos as { grado: number }[])
    porGrado.set(grado, (porGrado.get(grado) ?? 0) + 1)
  return { porGrado, ultimoPase: pase.data?.hecho_en ?? null }
}

export async function pasarDeGrado(cambios: CambioGrado[]): Promise<ResultadoPase> {
  const { data, error } = await supabase.rpc('pasar_de_grado', { p_cambios: cambios })
  if (error) throw error
  return data as ResultadoPase
}

// La consulta solo reconoce la credencial; las operaciones requieren confirmación.
export async function consultarCredencial(
  codigo: string,
): Promise<ConsultaCredencial | null> {
  const { data, error } = await supabase.rpc('consultar_credencial', {
    p_codigo: codigo.trim().toUpperCase(),
  })
  if (error) throw error
  if (!data) return null
  const fila = data as {
    persona: Omit<FilaPersona, 'correo'> & { tipo_persona: string }
    resumen: {
      prestamos_pendientes: number
      prestamos_atrasados: number
      max_dias_atraso: number
    }
    prestamos_pendientes: {
      prestamo_id: number
      codigo_ejemplar: string
      titulo: string
      fecha_prestamo: string
      fecha_limite: string | null
      esta_atrasado: boolean
      dias_atraso: number
    }[]
  }
  return {
    persona: {
      id: fila.persona.id,
      codigo: fila.persona.codigo,
      nombres: fila.persona.nombres,
      apellidoPaterno: fila.persona.apellido_paterno,
      apellidoMaterno: fila.persona.apellido_materno,
      dni: fila.persona.dni,
      tipoPersona: fila.persona.tipo_persona,
      grado: fila.persona.grado,
      seccion: fila.persona.seccion,
      celular: fila.persona.celular,
      activo: fila.persona.activo,
    },
    pendientes: fila.resumen.prestamos_pendientes,
    atrasados: fila.resumen.prestamos_atrasados,
    maxDiasAtraso: fila.resumen.max_dias_atraso,
    prestamos: fila.prestamos_pendientes.map((prestamo) => ({
      id: prestamo.prestamo_id,
      codigo: prestamo.codigo_ejemplar,
      titulo: prestamo.titulo,
      fechaPrestamo: prestamo.fecha_prestamo,
      fechaLimite: prestamo.fecha_limite,
      estaAtrasado: prestamo.esta_atrasado,
      diasAtraso: prestamo.dias_atraso,
    })),
  }
}
