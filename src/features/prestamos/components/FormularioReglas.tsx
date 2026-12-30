import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import type { ReglasPrestamo } from '../types'
import { useGuardarReglasPrestamo } from '../useReglasPrestamo'

const MAXIMO_PERMITIDO = 100

export function FormularioReglas({ reglas }: { reglas: ReglasPrestamo }) {
  const guardar = useGuardarReglasPrestamo()
  const [limitar, setLimitar] = useState(reglas.maximoPorPersona !== null)
  const [maximo, setMaximo] = useState(String(reglas.maximoPorPersona ?? 3))
  const [bloquear, setBloquear] = useState(reglas.bloquearAtrasados)
  const [errorMaximo, setErrorMaximo] = useState<string>()

  const enviar = () => {
    const cantidad = Number(maximo)
    const valido =
      Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= MAXIMO_PERMITIDO
    if (limitar && !valido) {
      setErrorMaximo(`Escribe un número entre 1 y ${MAXIMO_PERMITIDO}.`)
      return
    }
    setErrorMaximo(undefined)
    guardar.mutate({
      maximoPorPersona: limitar ? cantidad : null,
      bloquearAtrasados: bloquear,
    })
  }

  return (
    <form
      noValidate
      className="border-borde space-y-6 rounded-2xl border-2 bg-white p-5"
      onSubmit={(evento) => {
        evento.preventDefault()
        enviar()
      }}
      onChange={() => guardar.reset()}
    >
      {guardar.isSuccess && (
        <Alert variante="exito">
          Las reglas se guardaron. Se aplican desde el próximo préstamo.
        </Alert>
      )}
      {guardar.isError && (
        <Alert>
          No se pudieron guardar las reglas. Revisa tu conexión e intenta de nuevo.
        </Alert>
      )}
      <div className="space-y-3">
        <label className="flex min-h-12 items-center gap-3 text-lg font-bold">
          <input
            type="checkbox"
            className="size-6 shrink-0"
            checked={limitar}
            onChange={(evento) => setLimitar(evento.target.checked)}
          />
          Limitar cuántos materiales puede tener una persona a la vez
        </label>
        {limitar && (
          <TextField
            label="Cantidad máxima por persona"
            type="number"
            min="1"
            max={MAXIMO_PERMITIDO}
            value={maximo}
            error={errorMaximo}
            onChange={(evento) => setMaximo(evento.target.value)}
          />
        )}
      </div>
      <div>
        <label className="flex min-h-12 items-center gap-3 text-lg font-bold">
          <input
            type="checkbox"
            className="size-6 shrink-0"
            checked={bloquear}
            onChange={(evento) => setBloquear(evento.target.checked)}
          />
          No prestar a quien tiene materiales atrasados
        </label>
        <p className="text-tinta-suave">
          Solo cuentan los préstamos que tienen fecha límite.
        </p>
      </div>
      <Button type="submit" disabled={guardar.isPending}>
        {guardar.isPending ? 'Guardando…' : 'Guardar reglas'}
      </Button>
    </form>
  )
}
