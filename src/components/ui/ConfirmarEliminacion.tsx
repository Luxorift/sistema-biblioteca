import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Alert } from './Alert'
import { Button } from './Button'
import { Dialog } from './Dialog'

interface ConfirmarEliminacionProps {
  abierto: boolean
  titulo: string
  /** Qué se va a eliminar. El aviso de que no se puede deshacer se agrega siempre. */
  children: ReactNode
  error: string | null
  eliminando: boolean
  onConfirmar: () => void
  onCerrar: () => void
}

export function ConfirmarEliminacion({
  abierto,
  titulo,
  children,
  error,
  eliminando,
  onConfirmar,
  onCerrar,
}: ConfirmarEliminacionProps) {
  return (
    <Dialog abierto={abierto} titulo={titulo} onCerrar={onCerrar}>
      <div className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <p>
          {children} <strong>No se puede deshacer.</strong>
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            icono={Check}
            variante="peligro"
            disabled={eliminando}
            onClick={onConfirmar}
          >
            {eliminando ? 'Eliminando…' : 'Sí, eliminar'}
          </Button>
          <Button variante="secundario" onClick={onCerrar}>
            Cancelar
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
