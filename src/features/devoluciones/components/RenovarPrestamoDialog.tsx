import { CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/DatePicker'
import { Dialog } from '@/components/ui/Dialog'
import { AvisoReservas } from '@/features/reservas'
import { fechaBiblioteca, formatearFecha, sumarDias } from '@/lib/fechas'
import type { PrestamoPendiente } from '../types'
import { useRenovarPrestamo } from '../useDevoluciones'

const DIAS_SUGERIDOS = 7

interface RenovarPrestamoDialogProps {
  prestamo: PrestamoPendiente
  onCerrar: () => void
  onRenovado: (fechaLimite: string) => void
}

export function RenovarPrestamoDialog({
  prestamo,
  onCerrar,
  onRenovado,
}: RenovarPrestamoDialogProps) {
  const renovar = useRenovarPrestamo()
  const hoy = fechaBiblioteca()
  const { fechaLimite } = prestamo
  // La fecha nueva siempre alarga el plazo y nunca queda en el pasado.
  const minima = fechaLimite && fechaLimite >= hoy ? sumarDias(fechaLimite, 1) : hoy
  const [fecha, setFecha] = useState(
    sumarDias(fechaLimite && fechaLimite > hoy ? fechaLimite : hoy, DIAS_SUGERIDOS),
  )
  const [error, setError] = useState<string | null>(null)

  const guardar = async () => {
    setError(null)
    try {
      await renovar.mutateAsync({ prestamoId: prestamo.id, fechaLimite: fecha })
      onRenovado(fecha)
    } catch {
      setError(
        'No se pudo renovar. Puede que ya se haya devuelto: actualiza la página e intenta de nuevo.',
      )
    }
  }

  return (
    <Dialog abierto titulo="Renovar préstamo" onCerrar={onCerrar}>
      <div className="space-y-5">
        <p>
          <strong>{prestamo.persona}</strong> se quedará más días con{' '}
          <strong>{prestamo.titulo}</strong> ({prestamo.codigo}). Fecha límite actual:{' '}
          <strong>{formatearFecha(fechaLimite, 'sin fecha límite')}</strong>.
        </p>
        <AvisoReservas materialId={prestamo.materialId} />
        <DatePicker
          label="Nueva fecha límite"
          value={fecha}
          onChange={setFecha}
          min={minima}
        />
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button
            icono={CalendarPlus}
            disabled={!fecha || renovar.isPending}
            onClick={() => void guardar()}
          >
            {renovar.isPending ? 'Guardando…' : 'Sí, renovar'}
          </Button>
          <Button variante="secundario" onClick={onCerrar}>
            Cancelar
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
