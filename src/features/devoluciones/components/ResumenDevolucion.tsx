import { BookDown } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ListaDatos } from '@/components/ui/ListaDatos'
import { ResumenOperacion } from '@/components/ui/ResumenOperacion'
import { ReservasPorEntregar } from '@/features/reservas'
import { formatearFecha } from '@/lib/fechas'
import type { DevolucionConfirmada } from '../types'

interface ResumenDevolucionProps {
  devolucion: DevolucionConfirmada
  onOtra: () => void
}

export function ResumenDevolucion({ devolucion, onOtra }: ResumenDevolucionProps) {
  return (
    <ResumenOperacion
      titulo="Devolución registrada"
      descripcion="La copia quedó disponible para un nuevo préstamo."
      acciones={
        <Button icono={BookDown} onClick={onOtra}>
          Registrar otra devolución
        </Button>
      }
    >
      <ListaDatos
        datos={[
          ['Copia', devolucion.codigo],
          ['Material', devolucion.titulo],
          ['Devuelto por', devolucion.persona],
          ['Fecha de devolución', formatearFecha(devolucion.fechaDevolucion)],
        ]}
      />
      <ReservasPorEntregar materialId={devolucion.materialId} />
    </ResumenOperacion>
  )
}
