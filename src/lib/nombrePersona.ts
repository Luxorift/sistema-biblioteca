interface Nombre {
  nombres: string
  apellidoPaterno: string
  apellidoMaterno: string | null
}

/** "Ana Pérez Soto": para mensajes y documentos. Las listas ordenan por apellido. */
export function nombrePersona({ nombres, apellidoPaterno, apellidoMaterno }: Nombre) {
  return [nombres, apellidoPaterno, apellidoMaterno].filter(Boolean).join(' ')
}
