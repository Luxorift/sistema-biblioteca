import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ListaDatos } from '@/components/ui/ListaDatos'
import { ResumenOperacion } from '@/components/ui/ResumenOperacion'
import { formatearFecha } from '@/lib/fechas'
import type { PrestamoConfirmado } from '../types'

interface ResumenPrestamoProps {
  prestamo: PrestamoConfirmado
  onOtro: () => void
}

export function ResumenPrestamo({ prestamo, onOtro }: ResumenPrestamoProps) {
  return (
    <ResumenOperacion
      titulo="Préstamo registrado"
      descripcion="La copia quedó marcada como prestada."
      acciones={
        <Button icono={Plus} onClick={onOtro}>
          Registrar otro préstamo
        </Button>
      }
    >
      <ListaDatos
        datos={[
          ['Copia', prestamo.codigos.join(', ')],
          ['Material', prestamo.titulo],
          ['Entregado a', prestamo.persona],
          ['Fecha de préstamo', formatearFecha(prestamo.fechaPrestamo)],
          ['Fecha límite', formatearFecha(prestamo.fechaLimite, 'Sin fecha límite')],
        ]}
      />
    </ResumenOperacion>
  )
}
