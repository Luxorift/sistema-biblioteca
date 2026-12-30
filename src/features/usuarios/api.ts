import { supabase } from '@/lib/supabase'
import type { ActualizarUsuarioInput, CrearUsuarioInput, UsuarioSistema } from './types'

export async function obtenerUsuarios(): Promise<UsuarioSistema[]> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, activo, created_at')
    .order('nombre', { ascending: true })

  if (error) {
    throw new Error('No se pudieron obtener los usuarios del sistema: ' + error.message)
  }

  return (data ?? []) as UsuarioSistema[]
}

// Las funciones del servidor explican el rechazo en el cuerpo de la respuesta.
async function invocarFuncion<Respuesta>(
  nombre: string,
  cuerpo: object,
): Promise<Respuesta> {
  const { data, error } = await supabase.functions.invoke<Respuesta>(nombre, {
    body: cuerpo,
  })
  if (error) {
    const respuesta = (error as { context?: unknown }).context
    const detalle =
      respuesta instanceof Response
        ? ((await respuesta.json().catch(() => null)) as { error?: string } | null)
        : null
    throw new Error(
      detalle?.error ??
        'No se pudo conectar con el sistema. Revisa tu internet e intenta de nuevo.',
    )
  }
  return data as Respuesta
}

export async function crearUsuario(input: CrearUsuarioInput): Promise<UsuarioSistema> {
  const datos = await invocarFuncion<{ usuario?: UsuarioSistema } | null>(
    'crear-usuario',
    input,
  )
  if (!datos?.usuario) {
    throw new Error('No se recibió la confirmación del nuevo usuario.')
  }
  return datos.usuario
}

export async function cambiarContrasenaUsuario(
  usuarioId: string,
  password: string,
): Promise<void> {
  await invocarFuncion('cambiar-contrasena', { usuarioId, password })
}

export async function actualizarUsuario(
  id: string,
  input: ActualizarUsuarioInput,
): Promise<UsuarioSistema> {
  const { data, error } = await supabase
    .from('perfiles')
    .update(input)
    .eq('id', id)
    .select('id, nombre, rol, activo, created_at')
    .single()

  if (error) {
    throw new Error('No se pudo actualizar el usuario: ' + error.message)
  }

  return data as UsuarioSistema
}

export async function cambiarEstadoUsuario(
  id: string,
  activo: boolean,
): Promise<UsuarioSistema> {
  const { data, error } = await supabase
    .from('perfiles')
    .update({ activo })
    .eq('id', id)
    .select('id, nombre, rol, activo, created_at')
    .single()

  if (error) {
    throw new Error(
      `No se pudo ${activo ? 'activar' : 'desactivar'} el usuario: ${error.message}`,
    )
  }

  return data as UsuarioSistema
}
