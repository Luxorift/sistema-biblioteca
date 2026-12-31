import { LogOut, RotateCcw } from 'lucide-react'
import { PaginaCentrada } from '@/components/layout/PaginaCentrada'
import { Button } from '@/components/ui/Button'
import { useAuth } from './useAuth'

// Hay sesión, pero no se pudo leer el perfil: es un problema de conexión, no de permisos.
export function SinConexionPage() {
  const { reintentar, salir } = useAuth()

  return (
    <PaginaCentrada titulo="No pudimos conectar con la biblioteca">
      <p className="text-tinta-suave text-xl">
        Revisa tu conexión a internet. Si internet funciona, la base de datos puede estar
        iniciándose: espera unos minutos y pulsa Reintentar. Si continúa, avisa al
        administrador.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button icono={RotateCcw} onClick={reintentar}>
          Reintentar
        </Button>
        <Button
          icono={LogOut}
          variante="secundario"
          onClick={() => void salir().catch(() => {})}
        >
          Salir
        </Button>
      </div>
    </PaginaCentrada>
  )
}
