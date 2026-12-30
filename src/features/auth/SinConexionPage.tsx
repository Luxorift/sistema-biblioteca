import { Button } from '@/components/ui/Button'
import { useAuth } from './useAuth'

// Hay sesión, pero no se pudo leer el perfil: es un problema de conexión, no de permisos.
export function SinConexionPage() {
  const { reintentar, salir } = useAuth()

  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-6 p-6">
      <h1 className="text-3xl font-bold">No pudimos conectar con la biblioteca</h1>
      <p className="text-tinta-suave text-xl">
        Revisa tu conexión a internet. Si internet funciona, la base de datos puede estar
        iniciándose: espera unos minutos y pulsa Reintentar. Si continúa, avisa al
        administrador.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reintentar}>Reintentar</Button>
        <Button variante="secundario" onClick={() => void salir().catch(() => {})}>
          Salir
        </Button>
      </div>
    </main>
  )
}
