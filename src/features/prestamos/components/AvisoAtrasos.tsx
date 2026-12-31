import { Alert } from '@/components/ui/Alert'
import { useConsultarCredencial } from '@/features/personas/usePersonas'

// Avisa antes de prestar si la persona elegida todavía debe materiales atrasados.
export function AvisoAtrasos({ codigoPersona }: { codigoPersona: string }) {
  const atrasados = useConsultarCredencial(codigoPersona).data?.atrasados ?? 0
  if (atrasados === 0) return null
  return (
    <Alert>
      Esta persona tiene {atrasados}{' '}
      {atrasados === 1 ? 'préstamo atrasado' : 'préstamos atrasados'}.
    </Alert>
  )
}
