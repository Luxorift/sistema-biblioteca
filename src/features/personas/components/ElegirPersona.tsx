import { UserRound } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { BotonEscanear, useAtenderEscaneo } from '@/features/lector'
import { nombrePersona } from '@/lib/nombrePersona'
import { nombreSalon } from '@/lib/salon'
import { todosLosSalones } from '../types'
import { usePersonas } from '../usePersonas'

interface ElegirPersonaProps {
  onElegir: (codigo: string) => void
}

// Busca a una persona por sus datos o por su credencial y entrega su código.
export function ElegirPersona({ onElegir }: ElegirPersonaProps) {
  const [buscar, setBuscar] = useState('')
  const texto = buscar.trim()
  const personas = usePersonas(
    { buscar: texto, tipo: '', estado: '', correo: '', ...todosLosSalones, pagina: 0 },
    Boolean(texto),
  )
  const elegir = (codigo: string) => {
    setBuscar('')
    onElegir(codigo)
  }
  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'persona') return false
    elegir(codigo)
    return true
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <TextField
            label="Persona: nombre, DNI o credencial"
            value={buscar}
            onChange={(evento) => setBuscar(evento.target.value)}
            autoComplete="off"
          />
        </div>
        <BotonEscanear texto="Escanear credencial" />
      </div>
      {personas.isLoading && <p role="status">Buscando…</p>}
      {personas.isError && (
        <Alert>No se pudo buscar. Revisa la conexión e intenta de nuevo.</Alert>
      )}
      {texto && personas.data && (
        <ul className="grid gap-2" aria-label="Personas encontradas">
          {personas.data.personas.map((persona) => (
            <li key={persona.id}>
              <Button
                icono={UserRound}
                variante="secundario"
                className="w-full justify-start text-left"
                onClick={() => elegir(persona.codigo)}
              >
                {nombrePersona(persona)} · DNI {persona.dni} ·{' '}
                {nombreSalon(persona.grado, persona.seccion) || persona.tipoPersona}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {texto && personas.data?.total === 0 && (
        <p className="font-bold">No se encontró a nadie con ese dato.</p>
      )}
    </div>
  )
}
