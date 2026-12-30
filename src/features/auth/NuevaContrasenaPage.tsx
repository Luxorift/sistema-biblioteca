import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LoadingScreen } from '@/components/feedback/LoadingScreen'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { guardarContrasena } from './api'
import { FormularioContrasena } from './components/FormularioContrasena'
import { mensajeErrorContrasena } from './mensajesError'
import { useAuth } from './useAuth'

// Destino del enlace que llega por correo al recuperar la contraseña.
export function NuevaContrasenaPage() {
  const { session, cargando, recuperando, terminarRecuperacion, salir } = useAuth()
  const navegar = useNavigate()

  if (cargando) return <LoadingScreen />
  // Quien ya entró con su contraseña la cambia desde su cuenta, escribiendo la actual.
  if (session && !recuperando) return <Navigate to="/mi-cuenta" replace />

  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Elige una contraseña nueva</h1>
      {session ? (
        <FormularioContrasena
          mensajeError={mensajeErrorContrasena}
          onGuardar={async ({ nueva }) => {
            await guardarContrasena(nueva)
            terminarRecuperacion()
            void navegar('/', { replace: true })
          }}
        >
          <Button variante="secundario" onClick={() => void salir().catch(() => {})}>
            Cancelar
          </Button>
        </FormularioContrasena>
      ) : (
        <>
          <Alert>El enlace ya se usó o venció. Pide uno nuevo para continuar.</Alert>
          <Link
            to="/recuperar"
            className="text-primario inline-flex min-h-12 items-center font-bold underline"
          >
            Pedir otro enlace
          </Link>
        </>
      )}
    </main>
  )
}
