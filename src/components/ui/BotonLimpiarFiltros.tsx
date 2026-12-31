import { RotateCcw } from 'lucide-react'
import { Button } from './Button'

export function BotonLimpiarFiltros({ onClick }: { onClick: () => void }) {
  return (
    <Button variante="secundario" icono={RotateCcw} onClick={onClick}>
      Limpiar filtros
    </Button>
  )
}
