import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmarEliminacion } from '@/components/ui/ConfirmarEliminacion'
import { ErrorPersonaConHistorial } from '../api'
import type { Persona } from '../types'
import { useEliminarPersona } from '../usePersonas'

interface EliminarPersonaProps {
  persona: Persona
  onEliminada: () => void
}

export function EliminarPersona({ persona, onEliminada }: EliminarPersonaProps) {
  const eliminar = useEliminarPersona()
  const [abierto, setAbierto] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirmar = async () => {
    setError(null)
    try {
      await eliminar.mutateAsync(persona.id)
      onEliminada()
    } catch (causa) {
      setError(
        causa instanceof ErrorPersonaConHistorial
          ? 'Esta persona tiene préstamos en el historial y no se puede eliminar. Si ya no viene a la biblioteca, cambia su estado a Inactivo.'
          : 'No se pudo eliminar. Revisa tu conexión e intenta de nuevo.',
      )
    }
  }

  return (
    <>
      <Button
        icono={Trash2}
        variante="peligro-suave"
        onClick={() => {
          setError(null)
          setAbierto(true)
        }}
      >
        Eliminar persona
      </Button>
      <ConfirmarEliminacion
        abierto={abierto}
        titulo="Eliminar persona"
        error={error}
        eliminando={eliminar.isPending}
        onConfirmar={() => void confirmar()}
        onCerrar={() => setAbierto(false)}
      >
        Vas a eliminar a{' '}
        <strong>
          {persona.nombres} {persona.apellidoPaterno}
        </strong>{' '}
        (DNI {persona.dni}) y su credencial {persona.codigo}.
      </ConfirmarEliminacion>
    </>
  )
}
