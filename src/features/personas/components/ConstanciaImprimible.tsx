import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { nombrePersona } from '@/lib/nombrePersona'
import { nombreSalon } from '@/lib/salon'
import type { PersonaCredencial } from '../types'

interface ConstanciaImprimibleProps {
  persona: PersonaCredencial
  escuela: string
  responsable: string
}

export function ConstanciaImprimible({
  persona,
  escuela,
  responsable,
}: ConstanciaImprimibleProps) {
  const salon = nombreSalon(persona.grado, persona.seccion)
  return (
    <article className="constancia" aria-label="Constancia de no adeudo">
      <p className="text-center text-xl font-bold">{escuela || 'Biblioteca escolar'}</p>
      <h2 className="text-center text-2xl font-bold">
        CONSTANCIA DE NO ADEUDO DE BIBLIOTECA
      </h2>
      <p>La persona responsable de la biblioteca hace constar que:</p>
      <p className="text-center text-xl font-bold uppercase">{nombrePersona(persona)}</p>
      <p>
        con DNI N.° {persona.dni} y credencial de biblioteca {persona.codigo} (
        {[persona.tipoPersona, salon].filter(Boolean).join(', ')}), no tiene préstamos
        pendientes de devolución en esta biblioteca a la fecha de hoy.
      </p>
      <p>
        Se expide la presente a solicitud de la parte interesada, el{' '}
        {formatearFecha(fechaBiblioteca())}.
      </p>
      <div className="constancia-firma">
        <p className="font-bold">{responsable}</p>
        <p>Biblioteca · Firma y sello</p>
      </div>
    </article>
  )
}
