import type { PuestoRanking } from '../calcularReportes'

const PUESTOS_VISIBLES = 20

interface TablaRankingProps {
  titulo: string
  puestos: PuestoRanking[]
}

export function TablaRanking({ titulo, puestos }: TablaRankingProps) {
  return (
    <section className="space-y-3">
      <h3 className="text-xl font-bold">{titulo}</h3>
      <div className="border-borde overflow-x-auto rounded-2xl border-2 bg-white print:overflow-visible print:rounded-none">
        <table className="w-full border-collapse text-left">
          <thead className="bg-papel">
            <tr>
              <th className="p-3">Puesto</th>
              <th className="p-3">Nombre</th>
              <th className="p-3 text-right">Préstamos</th>
            </tr>
          </thead>
          <tbody>
            {puestos.slice(0, PUESTOS_VISIBLES).map((puesto, indice) => (
              <tr key={puesto.id} className="border-borde break-inside-avoid border-t-2">
                <td className="p-3">{indice + 1}</td>
                <td className="p-3 font-bold">
                  {puesto.nombre}
                  {puesto.detalle && (
                    <span className="text-tinta-suave block font-normal">
                      {puesto.detalle}
                    </span>
                  )}
                </td>
                <td className="p-3 text-right font-bold">{puesto.prestamos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {puestos.length > PUESTOS_VISIBLES && (
        <p className="text-tinta-suave">
          Se muestran los primeros {PUESTOS_VISIBLES} de {puestos.length}.
        </p>
      )}
    </section>
  )
}
