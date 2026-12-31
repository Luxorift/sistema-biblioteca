import { KeyRound } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PasswordField } from '@/components/ui/PasswordField'
import {
  esquemaContrasena,
  LARGO_MINIMO_CONTRASENA,
  type DatosContrasena,
} from '../schemas'

interface FormularioContrasenaProps {
  /** Pide la contraseña vigente: al cambiar la propia, no al recuperar una olvidada. */
  pedirActual?: boolean
  onGuardar: (datos: DatosContrasena) => Promise<void>
  mensajeError: (error: unknown) => string
  /** Botones adicionales junto a Guardar. */
  children?: ReactNode
}

export function FormularioContrasena({
  pedirActual = false,
  onGuardar,
  mensajeError,
  children,
}: FormularioContrasenaProps) {
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosContrasena>({
    resolver: zodResolver(esquemaContrasena(pedirActual)),
    defaultValues: { actual: '', nueva: '', repetida: '' },
  })

  const enviar = async (datos: DatosContrasena) => {
    setError(null)
    try {
      await onGuardar(datos)
    } catch (causa) {
      setError(mensajeError(causa))
    }
  }

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(evento) => void handleSubmit(enviar)(evento)}
    >
      {error && <Alert>{error}</Alert>}
      {pedirActual && (
        <PasswordField
          label="Contraseña actual"
          autoComplete="current-password"
          error={errors.actual?.message}
          {...register('actual')}
        />
      )}
      <PasswordField
        label={`Contraseña nueva (mínimo ${LARGO_MINIMO_CONTRASENA} caracteres)`}
        autoComplete="new-password"
        error={errors.nueva?.message}
        {...register('nueva')}
      />
      <PasswordField
        label="Repite la contraseña nueva"
        autoComplete="new-password"
        error={errors.repetida?.message}
        {...register('repetida')}
      />
      <div className="flex flex-wrap gap-3">
        <Button icono={KeyRound} type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar contraseña'}
        </Button>
        {children}
      </div>
    </form>
  )
}
