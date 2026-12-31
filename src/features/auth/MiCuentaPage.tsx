import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { cambiarContrasena } from './api'
import { FormularioContrasena } from './components/FormularioContrasena'
import { InstalarAplicacion } from './components/InstalarAplicacion'
import { mensajeErrorContrasena } from './mensajesError'
import { etiquetaRol } from './types'
import { useAuth } from './useAuth'

// Datos de quien está usando el sistema y cambio de su propia contraseña.
export function MiCuentaPage() {
  const { session, perfil } = useAuth()
  const [cambios, setCambios] = useState(0)
  const correo = session?.user.email ?? ''

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Mi cuenta"
        descripcion="Tus datos de acceso, tu contraseña y la aplicación en este equipo."
      />
      {perfil && (
        <Tarjeta>
          <p className="text-2xl font-bold">{perfil.nombre}</p>
          <p className="text-tinta-suave break-words">
            {correo} · {etiquetaRol[perfil.rol]}
          </p>
        </Tarjeta>
      )}
      <InstalarAplicacion />
      <Tarjeta>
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
      </Tarjeta>
    </div>
  )
}
