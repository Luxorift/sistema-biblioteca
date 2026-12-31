import { LogOut } from 'lucide-react'
import { PaginaCentrada } from '@/components/layout/PaginaCentrada'
import { Button } from '@/components/ui/Button'
import { useAuth } from './useAuth'

// El usuario existe en Supabase Auth pero no tiene perfil activo: el administrador debe habilitarlo.
export function NoAccessPage() {
  const { salir } = useAuth()

  return (
    <PaginaCentrada titulo="Tu cuenta no tiene acceso">
      <p className="text-tinta-suave text-xl">
        Tu usuario existe, pero está sin habilitar o fue desactivado. Avisa al
        administrador y vuelve a entrar.
      </p>
      <Button
        icono={LogOut}
        variante="secundario"
        onClick={() => void salir().catch(() => {})}
        className="self-start"
      >
        Salir
      </Button>
    </PaginaCentrada>
  )
}
