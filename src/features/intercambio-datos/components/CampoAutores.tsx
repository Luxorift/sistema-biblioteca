import { useState } from 'react'
import { TextField } from '@/components/ui/TextField'

interface CampoAutoresProps {
  label: string
  autores: string[]
  onCambiar: (autores: string[]) => void
}

// Conserva el texto tal como se escribe: separar los autores en cada tecla borraría
// los espacios y las barras antes de terminar el nombre.
export function CampoAutores({ label, autores, onCambiar }: CampoAutoresProps) {
  const [texto, setTexto] = useState(autores.join(' / '))
  return (
    <TextField
      label={label}
      value={texto}
      onChange={(evento) => {
        setTexto(evento.target.value)
        onCambiar(
          evento.target.value
            .split(/[/;\n]+/)
            .map((autor) => autor.trim())
            .filter(Boolean),
        )
      }}
    />
  )
}
