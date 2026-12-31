import { Search } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { BotonEscanear } from '@/features/lector'
import { leerIsbn } from '@/lib/isbn'

export interface EstadoBusquedaIsbn {
  buscando: boolean
  mensaje?: { variante: 'exito' | 'error'; texto: string }
}

interface BuscarPorIsbnProps {
  estado: EstadoBusquedaIsbn
  onBuscar: (isbn: string) => void
}

// Ahorra escribir: con el código de la contratapa se completa la ficha.
export function BuscarPorIsbn({ estado, onBuscar }: BuscarPorIsbnProps) {
  const [entrada, setEntrada] = useState('')
  const [error, setError] = useState<string>()

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    const isbn = leerIsbn(entrada)
    setError(isbn ? undefined : 'Ese número no es un ISBN. Revisa que esté completo.')
    if (isbn) onBuscar(isbn)
  }

  return (
    <Tarjeta aria-label="Completar con el código de la contratapa">
      <h2 className="text-2xl font-bold">Completa los datos con el código de barras</h2>
      <p className="text-tinta-suave">
        Escanea el código de la contratapa o escribe el ISBN que está debajo. Si el libro
        no aparece, llena la ficha a mano.
      </p>
      <form noValidate onSubmit={enviar} className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <TextField
            label="ISBN"
            inputMode="numeric"
            placeholder="978…"
            autoComplete="off"
            value={entrada}
            error={error}
            onChange={(evento) => {
              setEntrada(evento.target.value)
              setError(undefined)
            }}
          />
        </div>
        <Button
          icono={Search}
          type="submit"
          variante="secundario"
          disabled={estado.buscando}
        >
          {estado.buscando ? 'Buscando…' : 'Buscar datos'}
        </Button>
        <BotonEscanear texto="Escanear contratapa" />
      </form>
      {estado.mensaje && (
        <Alert variante={estado.mensaje.variante}>{estado.mensaje.texto}</Alert>
      )}
    </Tarjeta>
  )
}
