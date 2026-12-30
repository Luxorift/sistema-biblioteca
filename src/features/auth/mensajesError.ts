// Convierte los errores técnicos de Supabase en frases claras para el bibliotecario.
export function mensajeErrorLogin(error: unknown): string {
  const texto = error instanceof Error ? error.message.toLowerCase() : ''

  if (texto.includes('invalid login credentials')) {
    return 'El correo o la contraseña no son correctos. Revisa y vuelve a intentar.'
  }
  if (texto.includes('email not confirmed')) {
    return 'Tu correo aún no está confirmado. Pide ayuda al administrador.'
  }
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'No se pudo conectar con el sistema. Revisa tu internet; si funciona, espera unos minutos e intenta de nuevo.'
  }
  return 'No se pudo iniciar sesión. Intenta de nuevo en un momento.'
}

export function mensajeErrorContrasena(error: unknown): string {
  const codigo = (error as { code?: string } | null)?.code
  const texto = error instanceof Error ? error.message.toLowerCase() : ''

  if (codigo === 'invalid_credentials' || texto.includes('invalid login credentials')) {
    return 'La contraseña actual no es correcta. Revisa y vuelve a intentar.'
  }
  if (codigo === 'same_password') {
    return 'La contraseña nueva debe ser distinta de la que usas ahora.'
  }
  if (codigo === 'weak_password') {
    return 'Esa contraseña es muy fácil de adivinar. Elige una más larga.'
  }
  if (codigo?.startsWith('over_')) {
    return 'Se hicieron demasiados intentos. Espera un rato y vuelve a intentar.'
  }
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'No se pudo conectar con el sistema. Revisa tu internet e intenta de nuevo.'
  }
  return 'No se pudo completar. Intenta de nuevo en un momento o pide ayuda a un administrador.'
}
