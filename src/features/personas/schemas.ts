import { z } from 'zod'
import { ULTIMO_GRADO } from '@/lib/salon'
import { limpiarCelular } from '@/lib/whatsapp'

export const esquemaPersona = z.object({
  tipoPersonaId: z.number().positive('Elige el tipo de persona.'),
  nombres: z
    .string()
    .trim()
    .min(2, 'Escribe los nombres.')
    .max(120, 'Los nombres son demasiado largos.'),
  apellidoPaterno: z
    .string()
    .trim()
    .min(2, 'Escribe el apellido paterno.')
    .max(80, 'El apellido es demasiado largo.'),
  apellidoMaterno: z.string().trim().max(80, 'El apellido es demasiado largo.'),
  dni: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 números.'),
  correo: z
    .string()
    .trim()
    .max(160, 'El correo es demasiado largo.')
    .refine(
      (valor) => !valor || z.email().safeParse(valor).success,
      'El correo no parece válido.',
    ),
  grado: z.number().int().min(1).max(ULTIMO_GRADO).nullable(),
  seccion: z.string().trim().toUpperCase().max(20, 'La sección es demasiado larga.'),
  celular: z
    .string()
    .transform(limpiarCelular)
    .refine(
      (valor) => !valor || /^9\d{8}$/.test(valor),
      'El celular debe tener 9 números y empezar con 9.',
    ),
})

export type FormularioPersona = z.infer<typeof esquemaPersona>

export const esquemaEditarPersona = esquemaPersona.extend({ activo: z.boolean() })

export type FormularioEditarPersona = z.infer<typeof esquemaEditarPersona>
