import { ScanLine } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useLector } from '../LectorContext'

interface BotonEscanearProps {
  texto?: string
  className?: string
}

export function BotonEscanear({ texto = 'Escanear', className }: BotonEscanearProps) {
  const { abrirCamara } = useLector()
  return (
    <Button className={className} onClick={abrirCamara}>
      <ScanLine aria-hidden size={22} />
      {texto}
    </Button>
  )
}
