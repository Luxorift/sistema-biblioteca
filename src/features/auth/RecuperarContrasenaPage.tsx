import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { pedirRecuperacion } from './api'
import { mensajeErrorContrasena } from './mensajesError'
import { esquemaCorreo, type DatosCorreo } from './schemas'

export function RecuperarContrasenaPage() {
  const [enviado, setEnviado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosCorreo>({ resolver: zodResolver(esquemaCorreo) })

  const enviar = async ({ correo }: DatosCorreo) => {
    setError(null)
    setEnviado(false)
    try {
      await pedirRecuperacion(correo)
      setEnviado(true)
    } catch (causa) {
      setError(mensajeErrorContrasena(causa))
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Recuperar la contraseña</h1>
      <p className="text-tinta-suave text-xl">
        Escribe el correo con el que entras. Te enviaremos un enlace para elegir una
        contraseña nueva.
      </p>
      {error && <Alert>{error}</Alert>}
      {enviado && (
        <Alert variante="exito">
          Si ese correo tiene una cuenta, el enlace llegará en unos minutos. Ábrelo en
          esta misma computadora y revisa también la carpeta de correo no deseado.
        </Alert>
      )}
      <form
        noValidate
        className="space-y-5"
        onSubmit={(evento) => void handleSubmit(enviar)(evento)}
      >
        <TextField
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          error={errors.correo?.message}
          {...register('correo')}
        />
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Enviando…' : 'Enviar enlace'}
        </Button>
      </form>
      <p className="text-tinta-suave">
        ¿No te llega? Pide a un administrador que te ponga una contraseña nueva desde{' '}
        <strong>Usuarios y accesos</strong>.
      </p>
      <Link
        to="/login"
        className="text-primario inline-flex min-h-12 items-center font-bold underline"
      >
        Volver a iniciar sesión
      </Link>
    </main>
  )
}
