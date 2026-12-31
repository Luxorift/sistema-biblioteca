export const PERSONAS_POR_PAGINA = 25

/** Lo que se elige para filtrar. Vacío incluye todos los salones. */
export interface Salon {
  grado: string
  seccion: string
}

export const todosLosSalones: Salon = { grado: '', seccion: '' }

export interface TipoPersona {
  id: number
  nombre: string
}

export interface Persona {
  id: number
  codigo: string
  tipoPersonaId: number
  tipoPersona: string
  nombres: string
  apellidoPaterno: string
  apellidoMaterno: string | null
  dni: string
  correo: string | null
  grado: number | null
  seccion: string | null
  celular: string | null
  activo: boolean
  prestamosActivos?: number
}

export interface PersonaCredencial {
  id: number
  codigo: string
  nombres: string
  apellidoPaterno: string
  apellidoMaterno: string | null
  dni: string
  tipoPersona: string
  grado: number | null
  seccion: string | null
  celular: string | null
  activo: boolean
}

export interface PrestamoCredencial {
  id: number
  codigo: string
  titulo: string
  fechaPrestamo: string
  fechaLimite: string | null
  estaAtrasado: boolean
  diasAtraso: number
}

export interface ConsultaCredencial {
  persona: PersonaCredencial
  pendientes: number
  atrasados: number
  maxDiasAtraso: number
  prestamos: PrestamoCredencial[]
}

export interface DatosPersona {
  tipoPersonaId: number
  nombres: string
  apellidoPaterno: string
  apellidoMaterno: string
  dni: string
  correo: string
  grado: number | null
  seccion: string
  celular: string
}

/** Sin destino, el grado egresa: sus alumnos quedan inactivos. */
export interface CambioGrado {
  origen: number
  destino: number | null
}

export interface ResultadoPase {
  cambiadas: number
  egresadas: number
  /** Egresarían, pero siguen activas porque todavía deben materiales. */
  deudoras: number
}

export interface AlumnosPorGrado {
  porGrado: Map<number, number>
  ultimoPase: string | null
}

export interface DatosActualizarPersona extends DatosPersona {
  activo: boolean
}
