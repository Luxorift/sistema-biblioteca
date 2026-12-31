import { Edit2, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { TextField } from '@/components/ui/TextField'
import type { Ubicacion } from '../types'

interface Props {
  ubicaciones: Ubicacion[]
  onEditar: (item: Ubicacion) => void
  onEliminar: (item: Ubicacion) => void
}

export function TablaUbicaciones({ ubicaciones, onEditar, onEliminar }: Props) {
  const [busqueda, setBusqueda] = useState('')

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return ubicaciones
    return ubicaciones.filter(
      (u) =>
        u.estante.toLowerCase().includes(q) ||
        String(u.nivel).includes(q) ||
        `estante ${u.estante} nivel ${u.nivel}`.toLowerCase().includes(q),
    )
  }, [ubicaciones, busqueda])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="w-full sm:max-w-md">
          <TextField
            label="Buscar ubicación"
            placeholder="Filtrar por estante o nivel…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <p className="text-tinta-suave">
          {filtradas.length} de {ubicaciones.length} ubicaciones
        </p>
      </div>

      {filtradas.length === 0 ? (
        <SinResultados
          titulo={
            busqueda
              ? 'No se encontraron ubicaciones'
              : 'Aún no hay ubicaciones registradas'
          }
        >
          {busqueda
            ? 'Prueba con otra letra de estante o número de nivel.'
            : 'Usa el botón "Agregar nueva ubicación" para definir estantes.'}
        </SinResultados>
      ) : (
        <Tabla
          columnas={['Estante', 'Nivel (balda)', 'Acciones']}
          anchoMinimo="min-w-[500px]"
        >
          <tbody>
            {filtradas.map((item) => (
              <tr key={item.id}>
                <td className="font-bold">Estante {item.estante}</td>
                <td className="text-tinta-suave">Nivel {item.nivel}</td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variante="secundario"
                      onClick={() => onEditar(item)}
                      aria-label={`Editar Estante ${item.estante} Nivel ${item.nivel}`}
                    >
                      <Edit2 aria-hidden size={18} />
                      Editar
                    </Button>
                    <Button
                      variante="peligro-suave"
                      onClick={() => onEliminar(item)}
                      aria-label={`Eliminar Estante ${item.estante} Nivel ${item.nivel}`}
                    >
                      <Trash2 aria-hidden size={18} />
                      Eliminar
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  )
}
