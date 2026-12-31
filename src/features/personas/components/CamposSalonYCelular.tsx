import type { UseFormRegisterReturn } from 'react-hook-form'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import { grados, nombreGrado } from '@/lib/salon'

interface CamposSalonYCelularProps {
  campos: Record<'grado' | 'seccion' | 'celular', UseFormRegisterReturn>
  errores: Partial<Record<'grado' | 'seccion' | 'celular', { message?: string }>>
}

// Los comparten el registro y la edición de una persona.
export function CamposSalonYCelular({ campos, errores }: CamposSalonYCelularProps) {
  return (
    <div className="space-y-1">
      <div className="grid gap-5 md:grid-cols-3">
        <Select
          label="Grado (solo alumnos)"
          error={errores.grado?.message}
          {...campos.grado}
        >
          <option value="">Sin grado</option>
          {grados.map((grado) => (
            <option key={grado} value={grado}>
              {nombreGrado(grado)}
            </option>
          ))}
        </Select>
        <TextField
          label="Sección (opcional)"
          placeholder="Por ejemplo: B"
          error={errores.seccion?.message}
          {...campos.seccion}
        />
        <TextField
          label="Celular (opcional)"
          type="tel"
          inputMode="tel"
          error={errores.celular?.message}
          {...campos.celular}
        />
      </div>
      <p className="text-tinta-suave text-base">
        Si es un alumno, escribe el celular de su padre, madre o apoderado. Sirve para
        avisar por WhatsApp cuando no devuelve un libro.
      </p>
    </div>
  )
}
