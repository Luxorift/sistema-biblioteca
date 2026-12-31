import { Ban } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Textarea } from '@/components/ui/Textarea'
import type { PrestamoHistorico } from '../types'
import { useAnularPrestamo } from '../useHistorial'

interface AnularPrestamoDialogProps {
  prestamo: PrestamoHistorico
  onCerrar: () => void
  onAnulado: () => void
}

export function AnularPrestamoDialog({
  prestamo,
  onCerrar,
  onAnulado,
}: AnularPrestamoDialogProps) {
  const anular = useAnularPrestamo()
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)

  const guardar = async () => {
    if (!motivo.trim()) {
      setError('Escribe por qué lo anulas. Por ejemplo: persona equivocada.')
      return
    }
    setError(null)
    try {
      await anular.mutateAsync({ prestamoId: prestamo.id, motivo: motivo.trim() })
      onAnulado()
    } catch {
      setError('No se pudo anular. Actualiza la página e intenta de nuevo.')
    }
  }

  return (
    <Dialog abierto titulo="Anular préstamo" onCerrar={onCerrar}>
      <div className="space-y-5">
        <p>
          Anula solo un préstamo registrado por error: <strong>{prestamo.titulo}</strong>{' '}
          ({prestamo.codigo}) a <strong>{prestamo.persona}</strong>. Seguirá en el
          historial como anulado y no contará como atraso ni en los reportes.
          {!prestamo.fechaDevolucion && ' La copia volverá a quedar disponible.'}{' '}
          <strong>No se puede deshacer.</strong>
        </p>
        <Textarea
          label="Motivo"
          value={motivo}
          maxLength={300}
          onChange={(evento) => setMotivo(evento.target.value)}
        />
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button
            icono={Ban}
            variante="peligro"
            disabled={anular.isPending}
            onClick={() => void guardar()}
          >
            {anular.isPending ? 'Anulando…' : 'Sí, anular préstamo'}
          </Button>
          <Button variante="secundario" onClick={onCerrar}>
            Cancelar
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
