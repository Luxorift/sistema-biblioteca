import { Paginacion } from '@/components/ui/Paginacion'
import { Tabla } from '@/components/ui/Tabla'
import { usePaginas } from '@/lib/usePaginas'
import { columnasPersonas } from '../leerPersonas'
import type { PersonaExcel } from '../types'

const campos = Object.keys(columnasPersonas) as (keyof PersonaExcel)[]

export function TablaPersonasExcel({ personas }: { personas: PersonaExcel[] }) {
  const { visibles, pagina, paginas, setPagina } = usePaginas(personas)
  return (
    <section className="space-y-3">
      <h4 className="text-xl font-bold">Personas por registrar</h4>
      <Tabla
        columnas={campos.map((campo) => columnasPersonas[campo])}
        anchoMinimo="min-w-225"
      >
        <tbody>
          {visibles.map((persona) => (
            <tr key={persona.dni}>
              {campos.map((campo) => (
                <td key={campo}>{persona[campo] || '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </Tabla>
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        onCambiar={setPagina}
        etiqueta="Páginas de personas por registrar"
      />
    </section>
  )
}
