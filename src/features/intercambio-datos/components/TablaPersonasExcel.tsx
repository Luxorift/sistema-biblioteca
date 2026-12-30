import { Paginacion } from '@/components/ui/Paginacion'
import { usePaginas } from '@/lib/usePaginas'
import { columnasPersonas } from '../leerPersonas'
import type { PersonaExcel } from '../types'

const campos = Object.keys(columnasPersonas) as (keyof PersonaExcel)[]

export function TablaPersonasExcel({ personas }: { personas: PersonaExcel[] }) {
  const { visibles, pagina, paginas, setPagina } = usePaginas(personas)
  return (
    <section className="space-y-3">
      <h4 className="text-xl font-bold">Personas por registrar</h4>
      <div className="border-borde overflow-x-auto rounded-2xl border-2 bg-white">
        <table className="w-full min-w-225 border-collapse text-left">
          <thead className="bg-papel">
            <tr>
              {campos.map((campo) => (
                <th key={campo} className="p-4">
                  {columnasPersonas[campo]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibles.map((persona) => (
              <tr key={persona.dni} className="border-borde border-t-2">
                {campos.map((campo) => (
                  <td key={campo} className="p-4">
                    {persona[campo] || '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        onCambiar={setPagina}
        etiqueta="Páginas de personas por registrar"
      />
    </section>
  )
}
