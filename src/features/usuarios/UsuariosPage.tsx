import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { SinResultados } from '@/components/ui/SinResultados'
import { useAuth } from '@/features/auth'
import { CambiarContrasenaDialog } from './components/CambiarContrasenaDialog'
import { CrearUsuarioDialog } from './components/CrearUsuarioDialog'
import { EditarUsuarioDialog } from './components/EditarUsuarioDialog'
import { TablaUsuarios } from './components/TablaUsuarios'
import type { UsuarioSistema } from './types'
import { useUsuarios } from './useUsuarios'

export function UsuariosPage() {
  const { perfil } = useAuth()
  const { data: usuarios = [], isLoading, isError, error } = useUsuarios()

  const [modalCrearAbierto, setModalCrearAbierto] = useState(false)
  const [usuarioParaEditar, setUsuarioParaEditar] = useState<UsuarioSistema | null>(null)
  const [usuarioContrasena, setUsuarioContrasena] = useState<UsuarioSistema | null>(null)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)

  const manejarExitoCreacion = (nuevo: UsuarioSistema) => {
    setMensajeExito(`El usuario "${nuevo.nombre}" ha sido registrado exitosamente.`)
    setTimeout(() => setMensajeExito(null), 6000)
  }

  const manejarExitoEdicion = () => {
    setMensajeExito('Los cambios del usuario se han guardado correctamente.')
    setTimeout(() => setMensajeExito(null), 6000)
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Gestión de usuarios"
        descripcion="Control de cuentas, roles y permisos de acceso al sistema bibliotecario."
      >
        <Button onClick={() => setModalCrearAbierto(true)}>
          <UserPlus aria-hidden size={20} />
          Registrar nuevo usuario
        </Button>
      </EncabezadoPagina>

      {mensajeExito && <Alert variante="exito">{mensajeExito}</Alert>}

      {isError && (
        <Alert>
          {error instanceof Error
            ? error.message
            : 'No se pudieron cargar los usuarios. Recarga la página.'}
        </Alert>
      )}

      {isLoading ? (
        <IndicadorCarga
          mensaje="Cargando lista de usuarios…"
          subtexto="Obteniendo las cuentas registradas en el sistema bibliotecario."
        />
      ) : usuarios.length === 0 ? (
        <SinResultados titulo="No hay usuarios registrados">
          Usa el botón Registrar nuevo usuario para crear la primera cuenta.
        </SinResultados>
      ) : (
        <TablaUsuarios
          usuarios={usuarios}
          idUsuarioActual={perfil?.id}
          onEditar={(u) => setUsuarioParaEditar(u)}
          onCambiarContrasena={setUsuarioContrasena}
        />
      )}

      {/* Diálogos modales */}
      <CrearUsuarioDialog
        abierto={modalCrearAbierto}
        onCerrar={() => setModalCrearAbierto(false)}
        onExito={manejarExitoCreacion}
      />

      <EditarUsuarioDialog
        usuario={usuarioParaEditar}
        abierto={Boolean(usuarioParaEditar)}
        onCerrar={() => setUsuarioParaEditar(null)}
        onExito={manejarExitoEdicion}
        esUsuarioActual={usuarioParaEditar?.id === perfil?.id}
      />

      <CambiarContrasenaDialog
        usuario={usuarioContrasena}
        onCerrar={() => setUsuarioContrasena(null)}
        onExito={(usuario) => {
          setMensajeExito(
            `La contraseña de "${usuario.nombre}" se cambió. Entrégasela en persona.`,
          )
          setTimeout(() => setMensajeExito(null), 6000)
        }}
      />
    </div>
  )
}
