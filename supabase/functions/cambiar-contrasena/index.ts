import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import {
  atenderAdministrador,
  ErrorSolicitud,
  LARGO_MINIMO_CONTRASENA,
  responder,
} from '../_shared/administrador.ts'

// Un administrador asigna una contraseña nueva a quien olvidó la suya.
serve(
  atenderAdministrador(async (cuerpo, supabaseAdmin) => {
    const usuarioId = typeof cuerpo.usuarioId === 'string' ? cuerpo.usuarioId : ''
    const password = typeof cuerpo.password === 'string' ? cuerpo.password : ''
    if (!usuarioId) throw new ErrorSolicitud(400, 'Elige el usuario.')
    if (password.length < LARGO_MINIMO_CONTRASENA) {
      throw new ErrorSolicitud(400, 'La contraseña debe tener al menos 6 caracteres.')
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(usuarioId, {
      password,
    })
    if (error) {
      console.error('No se pudo cambiar la contraseña', usuarioId, error.message)
      throw new ErrorSolicitud(
        400,
        error.code === 'weak_password'
          ? 'Esa contraseña es muy fácil de adivinar. Elige una más larga.'
          : 'No se pudo cambiar la contraseña. Intenta de nuevo.',
      )
    }
    return responder({ ok: true })
  }),
)
