import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import { grados, nombreGrado } from '@/lib/salon'
import type { Salon } from '../types'

interface FiltroSalonProps {
  salon: Salon
  onCambiar: (salon: Salon) => void
}

export function FiltroSalon({ salon, onCambiar }: FiltroSalonProps) {
  return (
    <>
      <Select
        label="Grado"
        value={salon.grado}
        onChange={(evento) => onCambiar({ ...salon, grado: evento.target.value })}
      >
        <option value="">Todos los grados</option>
        {grados.map((grado) => (
          <option key={grado} value={grado}>
            {nombreGrado(grado)}
          </option>
        ))}
      </Select>
      <TextField
        label="Sección"
        value={salon.seccion}
        onChange={(evento) => onCambiar({ ...salon, seccion: evento.target.value })}
        placeholder="Por ejemplo: B"
      />
    </>
  )
}
