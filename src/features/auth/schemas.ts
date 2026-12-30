import { z } from 'zod'

export const LARGO_MINIMO_CONTRASENA = 6

const camposContrasena = {
  nueva: z
    .string()
    .min(
      LARGO_MINIMO_CONTRASENA,
      `La contraseña debe tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`,
    ),
  repetida: z.string().min(1, 'Escribe otra vez la contraseña nueva.'),
}

/** Con `pedirActual` también exige la contraseña con la que se entra hoy. */
export function esquemaContrasena(pedirActual: boolean) {
  return z
    .object({
      actual: pedirActual
        ? z.string().min(1, 'Escribe la contraseña que usas ahora.')
        : z.string(),
      ...camposContrasena,
    })
    .refine((datos) => datos.nueva === datos.repetida, {
      path: ['repetida'],
      message: 'Las dos contraseñas no son iguales.',
    })
}

export type DatosContrasena = z.infer<ReturnType<typeof esquemaContrasena>>

export const esquemaCorreo = z.object({
  correo: z
    .string()
    .trim()
    .min(1, 'Escribe tu correo.')
    .email('El correo parece incompleto.'),
})

export type DatosCorreo = z.infer<typeof esquemaCorreo>
