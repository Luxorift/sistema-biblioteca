import { MessageCircle } from 'lucide-react'
import { enlaceWhatsApp } from '@/lib/whatsapp'
import { clasesBoton } from './estilos'

interface BotonWhatsAppProps {
  celular: string
  mensaje: string
  /** A quién se avisa: distingue los botones iguales de una lista. */
  destinatario: string
}

// Abre WhatsApp en otra pestaña con el mensaje escrito; nada se envía solo.
export function BotonWhatsApp({ celular, mensaje, destinatario }: BotonWhatsAppProps) {
  return (
    <a
      className={clasesBoton('secundario', 'print:hidden')}
      href={enlaceWhatsApp(celular, mensaje)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Avisar por WhatsApp a ${destinatario}`}
    >
      <MessageCircle aria-hidden size={20} />
      Avisar por WhatsApp
    </a>
  )
}
