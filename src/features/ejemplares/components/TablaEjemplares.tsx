import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tabla } from '@/components/ui/Tabla'
import type { EjemplarDetallado } from '../types'
import { EstadoBadge } from './EstadoBadge'

interface TablaEjemplaresProps {
  ejemplares: EjemplarDetallado[]
  onEditar: (ejemplar: EjemplarDetallado) => void
}

export function TablaEjemplares({ ejemplares, onEditar }: TablaEjemplaresProps) {
  return (
    <Tabla
      columnas={[
        'Código',
        'Título del material',
        'Estado',
        'Ubicación',
        'Observaciones físicas',
        'Acciones',
      ]}
      anchoMinimo="min-w-[950px]"
      accionesFijas
    >
      <tbody>
        {ejemplares.map((ejemplar) => (
          <tr key={ejemplar.id}>
            <td className="font-mono font-bold whitespace-nowrap">{ejemplar.codigo}</td>
            <td>
              <span className="block font-bold">{ejemplar.titulo}</span>
              {ejemplar.autores.length > 0 && (
                <span className="text-tinta-suave block text-sm">
                  {ejemplar.autores.join(', ')}
                </span>
              )}
              {ejemplar.prestamoActivo && (
                <span className="mt-1 block text-sm font-bold">
                  Prestado a {ejemplar.prestamoActivo.persona}
                </span>
              )}
            </td>
            <td>
              <EstadoBadge estado={ejemplar.estado} />
            </td>
            <td>{ejemplar.ubicacion ?? '—'}</td>
            <td className="max-w-xs truncate text-sm">
              {ejemplar.observaciones ? (
                <span title={ejemplar.observaciones}>{ejemplar.observaciones}</span>
              ) : (
                <span className="text-tinta-suave">Sin observaciones</span>
              )}
            </td>
            <td>
              <Button
                icono={Pencil}
                variante="secundario"
                onClick={() => onEditar(ejemplar)}
              >
                Cambiar estado
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </Tabla>
  )
}
