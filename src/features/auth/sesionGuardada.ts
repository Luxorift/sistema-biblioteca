import type { Session } from '@supabase/supabase-js'

const claveSesion = () =>
  Object.keys(localStorage).find((nombre) => /^sb-.+-auth-token$/.test(nombre))

/** Para poder salir sin internet: Supabase no borra la sesión si el servidor no responde. */
export function olvidarSesion() {
  const clave = claveSesion()
  if (clave) localStorage.removeItem(clave)
}

// La sesión se renueva cada hora. Sin internet no se puede renovar y Supabase responde que
// no hay sesión, aunque la conserva: con ella se puede seguir consultando lo guardado.
export function sesionGuardada(): Session | null {
  try {
    const clave = claveSesion()
    const sesion = clave && (JSON.parse(localStorage.getItem(clave) ?? '') as Session)
    return sesion && sesion.user ? sesion : null
  } catch {
    return null
  }
}
