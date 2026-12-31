import { BookUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { BotonWhatsApp } from '@/components/ui/BotonWhatsApp'
import { Button } from '@/components/ui/Button'
import { Insignia } from '@/components/ui/Insignia'
import { useIniciarPrestamo } from '@/features/lector/useIniciarPrestamo'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { nombrePersona } from '@/lib/nombrePersona'
import { nombreSalon } from '@/lib/salon'
import { mensajeReservaLista } from '@/lib/whatsapp'
import type { Reserva } from '../types'

interface TarjetaReservaProps {
  reserva: Reserva
  /** Botones adicionales, después de los de avisar y prestar. */
  children?: ReactNode
}

export function TarjetaReserva({ reserva, children }: TarjetaReservaProps) {
  const iniciarPrestamo = useIniciarPrestamo()
  const { persona, titulo, turno, lista, creadaEn } = reserva
  const nombre = nombrePersona(persona)
  return (
    <li className="border-borde shadow-tarjeta flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-5">
      <div className="space-y-1">
        <p className="text-xl font-bold">{titulo}</p>
        <p>
          {nombre} · {nombreSalon(persona.grado, persona.seccion) || persona.tipoPersona}{' '}
          · {persona.codigo}
        </p>
        <p className="text-tinta-suave flex flex-wrap items-center gap-2">
          <Insignia tono={lista ? 'exito' : 'aviso'}>
            {lista ? 'Listo para recoger' : `En espera · turno ${turno}`}
          </Insignia>
          Reservado el {formatearFecha(fechaBiblioteca(creadaEn))}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {lista && persona.celular && (
          <BotonWhatsApp
            celular={persona.celular}
            destinatario={nombre}
            mensaje={mensajeReservaLista(nombre, titulo)}
          />
        )}
        {lista && (
          <Button icono={BookUp} onClick={() => iniciarPrestamo({ persona })}>
            Prestar a {persona.nombres}
          </Button>
        )}
        {children}
      </div>
    </li>
  )
}
