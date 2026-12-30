import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FormularioContrasena } from '@/features/auth'
import type { UsuarioSistema } from '../types'
import { useCambiarContrasenaUsuario } from '../useUsuarios'

interface Props {
  usuario: UsuarioSistema | null
  onCerrar: () => void
  onExito: (usuario: UsuarioSistema) => void
}

export function CambiarContrasenaDialog({ usuario, onCerrar, onExito }: Props) {
  const cambiar = useCambiarContrasenaUsuario()
  if (!usuario) return null

  return (
    <Dialog abierto titulo="Poner una contraseña nueva" onCerrar={onCerrar}>
      <div className="space-y-5">
        <p>
          <strong>{usuario.nombre}</strong> entrará con la contraseña que escribas aquí;
          la anterior dejará de servir.
        </p>
        <FormularioContrasena
          mensajeError={(error) =>
            error instanceof Error ? error.message : 'No se pudo cambiar la contraseña.'
          }
          onGuardar={async ({ nueva }) => {
            await cambiar.mutateAsync({ id: usuario.id, contrasena: nueva })
            onExito(usuario)
            onCerrar()
          }}
        >
          <Button variante="secundario" onClick={onCerrar}>
            Cancelar
          </Button>
        </FormularioContrasena>
      </div>
    </Dialog>
  )
}
