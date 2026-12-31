import { useState } from 'react'
import { Casilla } from '@/components/ui/Casilla'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { TarjetaDesplegable } from '@/components/ui/TarjetaDesplegable'
import { TextField } from '@/components/ui/TextField'
import { coincide } from '@/lib/texto'
import { erroresFila } from '../prepararImportacion'
import { nombresCampos, type FilaInventario } from '../types'
import { CampoAutores } from './CampoAutores'

const FILAS_POR_PAGINA = 20

export function RevisionFilas({
  filas,
  onCorregir,
}: {
  filas: FilaInventario[]
  onCorregir: (id: string, cambios: Partial<FilaInventario>) => void
}) {
  const [soloPendientes, setSoloPendientes] = useState(true)
  const [buscar, setBuscar] = useState('')
  const [pagina, setPagina] = useState(0)
  // Una fila en corrección sigue a la vista aunque ya sea válida: al escribir "15",
  // el "1" ya bastaría para darla por lista y la quitaría a mitad de la cifra.
  const [enCorreccion, setEnCorreccion] = useState<Set<string>>(new Set())
  const corregir = (id: string, cambios: Partial<FilaInventario>) => {
    setEnCorreccion((actuales) => new Set(actuales).add(id))
    onCorregir(id, cambios)
  }
  const filtradas = filas.filter(
    (f) =>
      (!soloPendientes || erroresFila(f).length > 0 || enCorreccion.has(f.id)) &&
      coincide(`${f.hoja} ${f.fila} ${f.titulo}`, buscar),
  )
  const paginaVisible = Math.min(
    pagina,
    Math.max(0, Math.ceil(filtradas.length / FILAS_POR_PAGINA) - 1),
  )
  return (
    <section className="space-y-4" aria-label="Corrección de filas">
      <h3 className="text-xl font-bold">Completa o corrige las filas</h3>
      <p>
        Los títulos, tomos, grados y años se conservan. Un año desconocido puede quedar
        vacío; una ubicación sí es obligatoria para crear las copias.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <Select
          label="Mostrar filas"
          value={soloPendientes ? 'pendientes' : 'todas'}
          onChange={(e) => {
            setSoloPendientes(e.target.value === 'pendientes')
            setEnCorreccion(new Set())
            setPagina(0)
          }}
        >
          <option value="pendientes">Solo filas con datos pendientes</option>
          <option value="todas">Todas las filas, incluidas las omitidas</option>
        </Select>
        <TextField
          label="Buscar título, hoja o fila"
          value={buscar}
          onChange={(e) => {
            setBuscar(e.target.value)
            setPagina(0)
          }}
        />
      </div>
      <p role="status">{filtradas.length} filas en esta vista.</p>
      {filtradas
        .slice(paginaVisible * FILAS_POR_PAGINA, (paginaVisible + 1) * FILAS_POR_PAGINA)
        .map((fila) => {
          const errores = erroresFila(fila)
          return (
            <TarjetaDesplegable
              key={fila.id}
              titulo={
                <>
                  {fila.hoja}, fila {fila.fila}: {fila.titulo} ·{' '}
                  {fila.omitir
                    ? 'Omitida'
                    : errores.length
                      ? `${errores.length} datos por revisar`
                      : 'Lista'}
                </>
              }
            >
              {errores.length > 0 && (
                <ul className="text-peligro list-inside list-disc font-bold">
                  {errores.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
              <Casilla
                checked={fila.omitir}
                onChange={(e) => corregir(fila.id, { omitir: e.target.checked })}
              >
                Omitir esta fila en esta importación
              </Casilla>
              <div className="grid gap-3 md:grid-cols-2">
                {(
                  [
                    'titulo',
                    'tipo',
                    'categoria',
                    'editorial',
                    'cantidad',
                    'anio',
                    'ubicacion',
                  ] as const
                ).map((campo) => (
                  <TextField
                    key={campo}
                    label={`${nombresCampos[campo]} (${fila.hoja}, fila ${fila.fila})`}
                    value={fila[campo]}
                    onChange={(e) => corregir(fila.id, { [campo]: e.target.value })}
                  />
                ))}
                <CampoAutores
                  label={`Autores separados por / (${fila.hoja}, fila ${fila.fila})`}
                  autores={fila.autores}
                  onCambiar={(autores) => corregir(fila.id, { autores })}
                />
              </div>
              <details>
                <summary className="min-h-12 cursor-pointer font-bold">
                  Ver datos originales del Excel
                </summary>
                <dl>
                  {Object.entries(fila.originales).map(([campo, valor]) => (
                    <div key={campo}>
                      <dt className="font-bold">
                        {nombresCampos[campo as keyof typeof nombresCampos]}
                      </dt>
                      <dd className="break-words">{valor || 'Vacío'}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </TarjetaDesplegable>
          )
        })}
      <Paginacion
        pagina={paginaVisible}
        paginas={Math.ceil(filtradas.length / FILAS_POR_PAGINA)}
        onCambiar={setPagina}
        etiqueta="Páginas de filas"
      />
    </section>
  )
}
