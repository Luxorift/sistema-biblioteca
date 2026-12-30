import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import {
  atenderAdministrador,
  ErrorSolicitud,
  LARGO_MINIMO_CONTRASENA,
  responder,
} from '../_shared/administrador.ts'

serve(
  atenderAdministrador(async (cuerpo, supabaseAdmin) => {
    // 1. Validar los datos del nuevo usuario
    const email =
      typeof cuerpo.email === 'string' ? cuerpo.email.trim().toLowerCase() : ''
    const password = typeof cuerpo.password === 'string' ? cuerpo.password : ''
    const nombre = typeof cuerpo.nombre === 'string' ? cuerpo.nombre.trim() : ''
    const rol = cuerpo.rol

    if (!email.includes('@')) {
      throw new ErrorSolicitud(400, 'Ingresa un correo electrónico válido.')
    }
    if (password.length < LARGO_MINIMO_CONTRASENA) {
      throw new ErrorSolicitud(400, 'La contraseña debe tener al menos 6 caracteres.')
    }
    if (nombre.length < 2) {
      throw new ErrorSolicitud(400, 'El nombre completo debe tener al menos 2 letras.')
    }
    if (rol !== 'admin' && rol !== 'bibliotecario') {
      throw new ErrorSolicitud(400, "El rol debe ser 'admin' o 'bibliotecario'.")
    }

    // 2. Crear el usuario en auth con la clave service_role
    const { data: usuarioCreado, error: errorCrearAuth } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { nombre },
      })
    if (errorCrearAuth || !usuarioCreado.user) {
      const repetido =
        errorCrearAuth?.code === 'email_exists' ||
        /already.*registered/i.test(errorCrearAuth?.message ?? '')
      throw new ErrorSolicitud(
        400,
        repetido
          ? 'Ya existe un usuario con ese correo electrónico.'
          : errorCrearAuth?.message || 'Error al crear la cuenta en Supabase Auth.',
      )
    }

    // 3. Crear la fila correspondiente en la tabla perfiles
    const { data: perfilCreado, error: errorPerfil } = await supabaseAdmin
      .from('perfiles')
      .upsert({ id: usuarioCreado.user.id, nombre, rol, activo: true })
      .select('id, nombre, rol, activo, created_at')
      .single()
    if (errorPerfil) {
      const { error: errorLimpieza } = await supabaseAdmin.auth.admin.deleteUser(
        usuarioCreado.user.id,
      )
      if (errorLimpieza) {
        console.error(
          'No se pudo revertir la cuenta sin perfil',
          usuarioCreado.user.id,
          errorLimpieza.message,
        )
      }
      throw new ErrorSolicitud(
        500,
        errorLimpieza
          ? 'No se pudo completar el registro. Solicita al administrador revisar la cuenta antes de reintentar.'
          : 'No se pudo crear el perfil. La cuenta se revirtió; puedes intentar nuevamente.',
      )
    }

    return responder({ ok: true, usuario: { ...perfilCreado, email } })
  }),
)
