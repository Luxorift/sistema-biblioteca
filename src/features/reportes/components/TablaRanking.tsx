import { Tabla } from '@/components/ui/Tabla'
import type { PuestoRanking } from '../calcularReportes'

const PUESTOS_VISIBLES = 20

interface TablaRankingProps {
  titulo: string
  puestos: PuestoRanking[]
}

export function TablaRanking({ titulo, puestos }: TablaRankingProps) {
  return (
    <section className="min-w-0 space-y-3">
      <h3 className="text-xl font-bold">{titulo}</h3>
      <Tabla columnas={['Puesto', 'Nombre', 'Préstamos']}>
        <tbody>
          {puestos.slice(0, PUESTOS_VISIBLES).map((puesto, indice) => (
            <tr key={puesto.id} className="break-inside-avoid">
              <td>{indice + 1}</td>
              <td className="font-bold">
                {puesto.nombre}
                {puesto.detalle && (
                  <span className="text-tinta-suave block font-normal">
                    {puesto.detalle}
                  </span>
                )}
              </td>
              <td className="font-bold">{puesto.prestamos}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      {puestos.length > PUESTOS_VISIBLES && (
        <p className="text-tinta-suave">
          Se muestran los primeros {PUESTOS_VISIBLES} de {puestos.length}.
        </p>
      )}
    </section>
  )
}
