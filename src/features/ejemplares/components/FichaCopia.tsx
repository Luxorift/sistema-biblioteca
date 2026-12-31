import { BookCopy, BookDown, BookUp } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Button } from '@/components/ui/Button'
import { ListaDatos } from '@/components/ui/ListaDatos'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import type { CopiaConsultada } from '../types'
import { EstadoBadge } from './EstadoBadge'

interface FichaCopiaProps {
  copia: CopiaConsultada
  textoPrestar: string
  onPrestar: (copia: CopiaConsultada) => void
}

// Qué es el libro escaneado, dónde va y qué se puede hacer con él ahora.
export function FichaCopia({ copia, textoPrestar, onPrestar }: FichaCopiaProps) {
  const { prestamoActivo: prestamo } = copia
  const atrasado = Boolean(
    prestamo?.fechaLimite && prestamo.fechaLimite < fechaBiblioteca(),
  )
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h3 className="text-xl font-bold">{copia.titulo}</h3>
        <p className="flex flex-wrap items-center gap-2">
          Libro · {copia.codigo} <EstadoBadge estado={copia.estado} />
        </p>
      </div>
      <ListaDatos
        datos={[
          ['Ubicación', copia.ubicacion ?? 'Pendiente de asignar'],
          ...(copia.observaciones
            ? [['Observaciones', copia.observaciones] as [string, string]]
            : []),
          ...(prestamo
            ? ([
                ['Lo tiene', `${prestamo.persona} (${prestamo.tipoPersona})`],
                ['Prestado el', formatearFecha(prestamo.fechaPrestamo)],
                [
                  'Fecha límite',
                  formatearFecha(prestamo.fechaLimite, 'Sin fecha límite'),
                ],
              ] as [string, string][])
            : []),
        ]}
      />
      {atrasado && <Alert>La devolución de este libro está atrasada.</Alert>}
      {!prestamo && copia.estado !== 'disponible' && (
        <Alert>Esta copia no se puede prestar. Revisa su estado en Copias.</Alert>
      )}
      <div className="flex flex-wrap gap-3">
        {copia.estado === 'disponible' && (
          <Button icono={BookUp} onClick={() => onPrestar(copia)}>
            {textoPrestar}
          </Button>
        )}
        {prestamo && (
          <BotonEnlace
            icono={BookDown}
            variante="primario"
            to={`/prestamos?tab=devolver&prestamoId=${prestamo.prestamoId}`}
          >
            Registrar devolución
          </BotonEnlace>
        )}
        <BotonEnlace icono={BookCopy} to={`/ejemplares?codigo=${copia.codigo}`}>
          Ver en Copias
        </BotonEnlace>
      </div>
    </div>
  )
}
