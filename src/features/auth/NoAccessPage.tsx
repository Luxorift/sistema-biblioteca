import { PaginaCentrada } from '@/components/layout/PaginaCentrada'
import { Button } from '@/components/ui/Button'
import { useAuth } from './useAuth'

// El usuario existe en Supabase Auth pero no tiene perfil activo: el administrador debe habilitarlo.
export function NoAccessPage() {
  const { salir } = useAuth()

  return (
    <PaginaCentrada titulo="Tu cuenta aún no tiene acceso">
      <p className="text-tinta-suave text-xl">
        Tu usuario existe, pero el administrador todavía no lo habilitó. Avísale y vuelve
        a entrar.
      </p>
      <Button
        variante="secundario"
        onClick={() => void salir().catch(() => {})}
        className="self-start"
      >
        Salir
      </Button>
    </PaginaCentrada>
  )
}
