import { KeyRound } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { LoadingScreen } from '@/components/feedback/LoadingScreen'
import { PaginaCentrada } from '@/components/layout/PaginaCentrada'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { guardarContrasena } from './api'
import { FormularioContrasena } from './components/FormularioContrasena'
import { mensajeErrorContrasena } from './mensajesError'
import { useAuth } from './useAuth'

// Destino del enlace que llega por correo al recuperar la contraseña.
export function NuevaContrasenaPage() {
  const { session, cargando, recuperando, terminarRecuperacion, salir } = useAuth()

  if (cargando) return <LoadingScreen />
  // Al terminar entra al sistema. Quien ya tenía sesión la cambia desde "Mi cuenta".
  if (session && !recuperando) return <Navigate to="/" replace />

  return (
    <PaginaCentrada titulo="Elige una contraseña nueva">
      {session ? (
        <FormularioContrasena
          mensajeError={mensajeErrorContrasena}
          onGuardar={async ({ nueva }) => {
            await guardarContrasena(nueva)
            terminarRecuperacion()
          }}
        >
          <Button variante="secundario" onClick={() => void salir().catch(() => {})}>
            Cancelar
          </Button>
        </FormularioContrasena>
      ) : (
        <>
          <Alert>El enlace ya se usó o venció. Pide uno nuevo para continuar.</Alert>
          <BotonEnlace icono={KeyRound} to="/recuperar">
            Pedir otro enlace
          </BotonEnlace>
        </>
      )}
    </PaginaCentrada>
  )
}
