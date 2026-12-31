// Todas las llamadas a Supabase de la autenticación viven aquí.
// Los componentes NO llaman a supabase directamente: usan estas funciones.
import { esFaltaDeConexion } from '@/lib/sinConexion/conexion'
import { supabase } from '@/lib/supabase'
import { olvidarSesion } from './sesionGuardada'
import type { Perfil } from './types'

export async function iniciarSesion(correo: string, contrasena: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: contrasena,
  })
  if (error) throw error
}

export async function cerrarSesion() {
  const { error } = await supabase.auth.signOut()
  if (!error) return
  if (!esFaltaDeConexion(error)) throw error
  olvidarSesion()
}

// Quien deja la sesión abierta no expone su cuenta: se comprueba la contraseña actual.
export async function cambiarContrasena(correo: string, actual: string, nueva: string) {
  await iniciarSesion(correo, actual)
  await guardarContrasena(nueva)
}

export async function guardarContrasena(nueva: string) {
  const { error } = await supabase.auth.updateUser({ password: nueva })
  if (error) throw error
}

export async function pedirRecuperacion(correo: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(correo, {
    redirectTo: `${window.location.origin}/nueva-contrasena`,
  })
  if (error) throw error
}

const ESPERA_MAXIMA_MS = 10_000

// Devuelve null si el usuario existe en Supabase Auth pero aún no tiene fila en "perfiles".
export async function obtenerPerfil(usuarioId: string): Promise<Perfil | null> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, activo')
    .eq('id', usuarioId)
    // Sin este límite, una red que no responde dejaría la pantalla de inicio cargando.
    .abortSignal(AbortSignal.timeout(ESPERA_MAXIMA_MS))
    .maybeSingle()
  if (error) throw error
  return data as Perfil | null
}
