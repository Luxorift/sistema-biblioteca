import { RotateCcw } from 'lucide-react'
import { Button } from './Button'

export function BotonLimpiarFiltros({ onClick }: { onClick: () => void }) {
  return (
    <Button variante="secundario" onClick={onClick}>
      <RotateCcw aria-hidden size={20} />
      Limpiar filtros
    </Button>
  )
}
