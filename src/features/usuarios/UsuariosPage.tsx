import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { SinResultados } from '@/components/ui/SinResultados'
import { useAuth } from '@/features/auth'
import { useMensajeTemporal } from '@/lib/useMensajeTemporal'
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
  const [mensajeExito, mostrarExito] = useMensajeTemporal()

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Gestión de usuarios"
        descripcion="Control de cuentas, roles y permisos de acceso al sistema bibliotecario."
      >
        <Button icono={UserPlus} onClick={() => setModalCrearAbierto(true)}>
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
          onExito={mostrarExito}
        />
      )}

      {/* Diálogos modales */}
      <CrearUsuarioDialog
        abierto={modalCrearAbierto}
        onCerrar={() => setModalCrearAbierto(false)}
        onExito={({ nombre }) => mostrarExito(`El usuario "${nombre}" quedó registrado.`)}
      />

      <EditarUsuarioDialog
        usuario={usuarioParaEditar}
        abierto={Boolean(usuarioParaEditar)}
        onCerrar={() => setUsuarioParaEditar(null)}
        onExito={() => mostrarExito('Los cambios del usuario se guardaron.')}
        esUsuarioActual={usuarioParaEditar?.id === perfil?.id}
      />

      <CambiarContrasenaDialog
        usuario={usuarioContrasena}
        onCerrar={() => setUsuarioContrasena(null)}
        onExito={({ nombre }) =>
          mostrarExito(`La contraseña de "${nombre}" se cambió. Entrégasela en persona.`)
        }
      />
    </div>
  )
}
