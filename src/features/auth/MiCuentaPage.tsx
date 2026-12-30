import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { cambiarContrasena } from './api'
import { FormularioContrasena } from './components/FormularioContrasena'
import { mensajeErrorContrasena } from './mensajesError'
import { etiquetaRol } from './types'
import { useAuth } from './useAuth'

// Datos de quien está usando el sistema y cambio de su propia contraseña.
export function MiCuentaPage() {
  const { session, perfil } = useAuth()
  const [cambios, setCambios] = useState(0)
  const correo = session?.user.email ?? ''

  return (
    <div className="mx-auto max-w-xl space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-3xl font-bold">Mi cuenta</h1>
        <Link
          to="/"
          className="border-borde hover:bg-papel inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 bg-white px-5 text-lg font-bold transition-all active:scale-[0.98]"
        >
          <ArrowLeft aria-hidden size={20} />
          Volver al inicio
        </Link>
      </div>
      {perfil && (
        <section className="border-borde rounded-2xl border-2 bg-white p-5">
          <p className="text-2xl font-bold">{perfil.nombre}</p>
          <p className="text-tinta-suave break-words">
            {correo} · {etiquetaRol[perfil.rol]}
          </p>
        </section>
      )}
      <section className="border-borde space-y-5 rounded-2xl border-2 bg-white p-5">
        <h2 className="text-2xl font-bold">Cambiar mi contraseña</h2>
        {cambios > 0 && (
          <Alert variante="exito">
            Tu contraseña se cambió. Úsala la próxima vez que entres.
          </Alert>
        )}
        {/* La clave vacía los campos después de cada cambio. */}
        <FormularioContrasena
          key={cambios}
          pedirActual
          mensajeError={mensajeErrorContrasena}
          onGuardar={async ({ actual, nueva }) => {
            await cambiarContrasena(correo, actual, nueva)
            setCambios((numero) => numero + 1)
          }}
        />
      </section>
    </div>
  )
}
