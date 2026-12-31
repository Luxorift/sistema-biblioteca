export interface CopiaDisponible {
  id: number
  codigo: string
  titulo: string
  ubicacion: string | null
}

export interface MaterialPrestable {
  id: number
  titulo: string
  editorial: string | null
  anio: number | null
  tipo: string
  categoria: string | null
  autores: string[]
  copias: CopiaDisponible[]
  cantidadCopias: number
}

export interface PersonaPrestataria {
  id: number
  codigo: string
  nombreCompleto: string
  dni: string
  tipo: string
}

/** Lo que ya se escaneó antes de abrir el formulario de préstamo. */
export interface InicioPrestamo {
  /** Distinto en cada atención: empieza un formulario nuevo aunque sea la misma persona. */
  id: number
  persona?: PersonaPrestataria
  codigoCopia?: string
}

export interface DatosPrestamo {
  ejemplarIds: number[]
  cantidad: number
  personaId: number
  fechaPrestamo: string
  tieneFechaLimite: boolean
  fechaLimite: string
}

export interface PrestamoConfirmado {
  codigos: string[]
  titulo: string
  persona: string
  fechaPrestamo: string
  fechaLimite: string | null
}

// Histórico de préstamos
export interface PrestamoHistorico {
  id: number
  materialId: number
  personaId: number
  codigo: string
  titulo: string
  persona: string
  dni: string
  tipoPersona: string
  grado: number | null
  seccion: string | null
  /** Del apoderado, si es un alumno. */
  celular: string | null
  fechaPrestamo: string
  fechaLimite: string | null
  fechaDevolucion: string | null
  estaAtrasado: boolean
  diasAtraso: number
  /** Un préstamo anulado se registró por error: se conserva, pero no cuenta. */
  anulado: boolean
  motivoAnulacion: string | null
}

export interface ReglasPrestamo {
  /** Materiales que una persona puede tener a la vez; null si no hay límite. */
  maximoPorPersona: number | null
  /** Impide prestar a quien tiene materiales atrasados. */
  bloquearAtrasados: boolean
}

export interface AjustesBiblioteca {
  reglas: ReglasPrestamo
  /** Cualquiera puede buscar libros sin cuenta. */
  consultaPublica: boolean
}
