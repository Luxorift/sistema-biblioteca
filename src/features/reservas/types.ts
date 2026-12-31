export interface Reserva {
  id: number
  creadaEn: string
  materialId: number
  titulo: string
  /** Orden de llegada entre quienes esperan el mismo material. */
  turno: number
  /** Ya hay una copia en la biblioteca para esta persona. */
  lista: boolean
  persona: PersonaReserva
}

export interface PersonaReserva {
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
