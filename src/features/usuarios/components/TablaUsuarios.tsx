import { Check, Edit2, KeyRound, Power, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Insignia } from '@/components/ui/Insignia'
import { Tabla } from '@/components/ui/Tabla'
import { etiquetaRol } from '@/features/auth'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import type { UsuarioSistema } from '../types'
import { useCambiarEstadoUsuario } from '../useUsuarios'

interface Props {
  usuarios: UsuarioSistema[]
  idUsuarioActual?: string
  onEditar: (usuario: UsuarioSistema) => void
  onCambiarContrasena: (usuario: UsuarioSistema) => void
  onExito: (mensaje: string) => void
}

export function TablaUsuarios({
  usuarios,
  idUsuarioActual,
  onEditar,
  onCambiarContrasena,
  onExito,
}: Props) {
  const cambiarEstadoMutation = useCambiarEstadoUsuario()
  const [usuarioConfirmar, setUsuarioConfirmar] = useState<UsuarioSistema | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const ejecutarCambioEstado = async () => {
    if (!usuarioConfirmar) return
    setErrorAccion(null)
    try {
      await cambiarEstadoMutation.mutateAsync({
        id: usuarioConfirmar.id,
        activo: !usuarioConfirmar.activo,
      })
      onExito(
        usuarioConfirmar.activo
          ? `La cuenta de "${usuarioConfirmar.nombre}" quedó desactivada. Ya no puede entrar.`
          : `La cuenta de "${usuarioConfirmar.nombre}" quedó activa. Ya puede entrar.`,
      )
      setUsuarioConfirmar(null)
    } catch (err) {
      setErrorAccion(err instanceof Error ? err.message : 'Error al cambiar estado.')
    }
  }

  return (
    <>
      <Tabla
        columnas={['Nombre', 'Rol', 'Estado', 'Fecha de registro', 'Acciones']}
        anchoMinimo="min-w-[750px]"
        accionesFijas
      >
        <tbody>
          {usuarios.map((usuario) => {
            const esActual = usuario.id === idUsuarioActual
            return (
              <tr key={usuario.id}>
                <td>
                  <p className="font-bold">{usuario.nombre}</p>
                  {esActual && (
                    <span className="text-realce inline-block text-sm font-semibold">
                      (Tu cuenta actual)
                    </span>
                  )}
                </td>
                <td>
                  <Insignia tono={usuario.rol === 'admin' ? 'especial' : 'info'}>
                    {usuario.rol === 'admin' ? (
                      <ShieldAlert aria-hidden size={16} />
                    ) : (
                      <ShieldCheck aria-hidden size={16} />
                    )}
                    {etiquetaRol[usuario.rol]}
                  </Insignia>
                </td>
                <td>
                  <Insignia tono={usuario.activo ? 'exito' : 'neutro'}>
                    {usuario.activo ? 'Activa' : 'Inactiva'}
                  </Insignia>
                </td>
                <td className="text-tinta-suave">
                  {formatearFecha(fechaBiblioteca(usuario.created_at))}
                </td>
                <td>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      icono={Edit2}
                      variante="secundario"
                      onClick={() => onEditar(usuario)}
                      aria-label={`Editar a ${usuario.nombre}`}
                    >
                      Editar
                    </Button>
                    {!esActual && (
                      <Button
                        icono={KeyRound}
                        variante="secundario"
                        onClick={() => onCambiarContrasena(usuario)}
                        aria-label={`Cambiar la contraseña de ${usuario.nombre}`}
                      >
                        Contraseña
                      </Button>
                    )}
                    {!esActual && (
                      <Button
                        icono={Power}
                        variante={usuario.activo ? 'peligro-suave' : 'secundario'}
                        onClick={() => setUsuarioConfirmar(usuario)}
                      >
                        {usuario.activo ? 'Desactivar' : 'Activar'}
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </Tabla>

      {/* Modal de confirmación para activar o desactivar cuenta */}
      <Dialog
        abierto={Boolean(usuarioConfirmar)}
        titulo={
          usuarioConfirmar?.activo ? 'Desactivar acceso de usuario' : 'Activar cuenta'
        }
        onCerrar={() => {
          setUsuarioConfirmar(null)
          setErrorAccion(null)
        }}
      >
        {usuarioConfirmar && (
          <div className="space-y-5">
            {errorAccion && <Alert>{errorAccion}</Alert>}
            <p className="text-lg">
              {usuarioConfirmar.activo ? (
                <>
                  ¿Estás seguro de que deseas desactivar la cuenta de{' '}
                  <strong className="text-tinta">{usuarioConfirmar.nombre}</strong>? El
                  usuario ya no podrá iniciar sesión en la biblioteca hasta que sea
                  reactivado.
                </>
              ) : (
                <>
                  ¿Deseas reactivar la cuenta de{' '}
                  <strong className="text-tinta">{usuarioConfirmar.nombre}</strong>? Podrá
                  volver a acceder al sistema.
                </>
              )}
            </p>

            <div className="flex flex-wrap gap-3">
              <Button
                icono={Check}
                variante={usuarioConfirmar.activo ? 'peligro' : 'primario'}
                onClick={ejecutarCambioEstado}
                disabled={cambiarEstadoMutation.isPending}
              >
                {cambiarEstadoMutation.isPending
                  ? 'Guardando…'
                  : usuarioConfirmar.activo
                    ? 'Sí, desactivar cuenta'
                    : 'Sí, activar cuenta'}
              </Button>
              <Button
                variante="secundario"
                onClick={() => {
                  setUsuarioConfirmar(null)
                  setErrorAccion(null)
                }}
                disabled={cambiarEstadoMutation.isPending}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
