import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export const LARGO_MINIMO_CONTRASENA = 6

export function responder(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

/** Error con un mensaje que se puede mostrar en la pantalla del administrador. */
export class ErrorSolicitud extends Error {
  constructor(
    readonly status: number,
    mensaje: string,
  ) {
    super(mensaje)
  }
}

// Comprueba con la sesión de quien llama que sea un administrador activo y solo
// entonces entrega el cliente con permisos para administrar cuentas.
async function clienteAdministrador(req: Request) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    throw new ErrorSolicitud(
      500,
      'Variables de entorno de Supabase no configuradas en la Edge Function.',
    )
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    throw new ErrorSolicitud(401, 'No autorizado. Se requiere token de sesión.')
  }
  const supabaseLlamador = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })
  const { data, error } = await supabaseLlamador.auth.getUser()
  if (error || !data.user) {
    throw new ErrorSolicitud(401, 'Sesión no válida o expirada. Vuelve a iniciar sesión.')
  }

  const { data: perfil, error: errorPerfil } = await supabaseLlamador
    .from('perfiles')
    .select('rol, activo')
    .eq('id', data.user.id)
    .single()
  if (errorPerfil || !perfil) {
    throw new ErrorSolicitud(403, 'Perfil de usuario llamador no encontrado.')
  }
  if (!perfil.activo || perfil.rol !== 'admin') {
    throw new ErrorSolicitud(
      403,
      'Acceso denegado. Solo los administradores pueden administrar cuentas.',
    )
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false },
  })
}

type ClienteAdministrador = Awaited<ReturnType<typeof clienteAdministrador>>

/** Atiende un POST de un administrador: `accion` recibe el cuerpo y devuelve la respuesta. */
export function atenderAdministrador(
  accion: (
    cuerpo: Record<string, unknown>,
    supabaseAdmin: ClienteAdministrador,
  ) => Promise<Response>,
) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') {
      return responder({ error: 'Método no permitido. Use POST.' }, 405)
    }
    try {
      const supabaseAdmin = await clienteAdministrador(req)
      const cuerpo: unknown = await req.json().catch(() => null)
      return await accion(
        cuerpo && typeof cuerpo === 'object' ? (cuerpo as Record<string, unknown>) : {},
        supabaseAdmin,
      )
    } catch (error) {
      if (error instanceof ErrorSolicitud) {
        return responder({ error: error.message }, error.status)
      }
      const mensaje =
        error instanceof Error ? error.message : 'Error inesperado del servidor.'
      return responder({ error: mensaje }, 500)
    }
  }
}
