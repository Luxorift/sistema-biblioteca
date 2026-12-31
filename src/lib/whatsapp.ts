import { formatearFecha } from './fechas'

const PREFIJO_PERU = '51'

/** Deja solo los 9 números: la gente escribe "987 654 321" o "+51 987654321". */
export function limpiarCelular(texto: string): string {
  return texto.replace(/[\s().-]/g, '').replace(/^(\+|00)?51(?=9\d{8}$)/, '')
}

/** Abre WhatsApp con el mensaje ya escrito. Solo se envía si la persona pulsa Enviar. */
export function enlaceWhatsApp(celular: string, mensaje: string): string {
  return `https://wa.me/${PREFIJO_PERU}${celular}?text=${encodeURIComponent(mensaje)}`
}

const SALUDO = 'Hola, le escribimos de la biblioteca de la escuela.'

export function mensajeAtraso(
  nombre: string,
  prestamos: { titulo: string; fechaLimite: string | null }[],
): string {
  const lista = prestamos.map(
    ({ titulo, fechaLimite }) =>
      `• ${titulo} (debía devolverse el ${formatearFecha(fechaLimite)})`,
  )
  return [
    `${SALUDO} ${nombre} tiene pendiente de devolver:`,
    ...lista,
    'Por favor, ayúdenos a que lo devuelva cuanto antes. ¡Gracias!',
  ].join('\n')
}

export function mensajeReservaLista(nombre: string, titulo: string): string {
  return `${SALUDO} Ya está disponible "${titulo}", que ${nombre} reservó. Puede pasar a recogerlo. ¡Gracias!`
}
