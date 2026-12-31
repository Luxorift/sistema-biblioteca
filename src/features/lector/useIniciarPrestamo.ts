import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import type { CopiaConsultada } from '@/features/ejemplares/types'
import type { PersonaCredencial } from '@/features/personas/types'
import type { InicioPrestamo } from '@/features/prestamos/types'

interface Escaneado {
  persona?: PersonaCredencial
  copia?: CopiaConsultada
}

// Abre el formulario de préstamo con lo escaneado ya elegido. No registra nada.
export function useIniciarPrestamo() {
  const navegar = useNavigate()
  const cliente = useQueryClient()
  return ({ persona, copia }: Escaneado) => {
    const apellidos = [persona?.apellidoPaterno, persona?.apellidoMaterno]
      .filter(Boolean)
      .join(' ')
    const inicio: InicioPrestamo = {
      id: Date.now(),
      persona: persona && {
        id: persona.id,
        codigo: persona.codigo,
        nombreCompleto: `${apellidos}, ${persona.nombres}`,
        dni: persona.dni,
        tipo: persona.tipoPersona,
      },
      codigoCopia: copia?.codigo,
    }
    // La copia pudo registrarse hace un momento, incluso desde otro equipo.
    if (copia) void cliente.invalidateQueries({ queryKey: ['materiales', 'prestables'] })
    navegar('/prestamos?tab=prestar', { state: { inicio } })
  }
}
