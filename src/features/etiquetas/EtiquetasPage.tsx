import { Eye, ListChecks, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Paginacion } from '@/components/ui/Paginacion'
import { Pestanas } from '@/components/ui/Pestanas'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { useAtenderEscaneo } from '@/features/lector'
import { cn } from '@/lib/cn'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { EtiquetaImprimible } from './components/EtiquetaImprimible'
import { FiltrosEtiquetas } from './components/FiltrosEtiquetas'
import type { FormatoEtiqueta } from './types'
import { useCopiasParaEtiquetas } from './useEtiquetas'
import { useImprimiendo } from './useImprimiendo'

export function EtiquetasPage() {
  const [parametros] = useSearchParams()
  const materialIdParam = parametros.get('materialId')
  const codigosParam = parametros.get('codigos')

  const { data: copias = [], isLoading, isError } = useCopiasParaEtiquetas()

  const [busqueda, setBusqueda] = useState('')
  const [formato, setFormato] = useState<FormatoEtiqueta>('ambos')
  const [vistaPrevia, setVistaPrevia] = useState(false)
  const imprimiendo = useImprimiendo()

  // Inicializar selección según query params si existen
  const [seleccionados, setSeleccionados] = useState<Set<number>>(() => new Set())
  const [parametrosInicializados, setParametrosInicializados] = useState(false)

  // Al cargar las copias, preseleccionar según params si aplica
  if (!parametrosInicializados && copias.length > 0) {
    const inicial = new Set<number>()
    const codigosFiltro = codigosParam
      ? codigosParam.split(',').map((c) => c.trim().toUpperCase())
      : []

    for (const c of copias) {
      if (materialIdParam && String(c.materialId) === materialIdParam) {
        inicial.add(c.id)
      } else if (
        codigosFiltro.length > 0 &&
        codigosFiltro.includes(c.codigo.toUpperCase())
      ) {
        inicial.add(c.id)
      }
    }

    if (inicial.size > 0) {
      setSeleccionados(inicial)
      setVistaPrevia(true) // Si viene de guardar material o buscar, mostrar directo vista previa
    }
    setParametrosInicializados(true)
  }

  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'libro') return false
    setBusqueda(codigo)
    setVistaPrevia(false)
    return true
  })

  // Filtrado de copias en pantalla
  const copiasFiltradas = useMemo(
    () =>
      copias.filter((c) =>
        coincide(
          `${c.codigo} ${c.titulo} ${c.autores.join(' ')} ${c.ubicacion ?? ''}`,
          busqueda,
        ),
      ),
    [copias, busqueda],
  )
  const { visibles, pagina, paginas, setPagina } = usePaginas(copiasFiltradas)

  const idsFiltrados = useMemo(() => copiasFiltradas.map((c) => c.id), [copiasFiltradas])

  const todasSeleccionadas =
    idsFiltrados.length > 0 && idsFiltrados.every((id) => seleccionados.has(id))

  const toggleTodas = () => {
    setSeleccionados((prev) => {
      const siguiente = new Set(prev)
      if (todasSeleccionadas) {
        for (const id of idsFiltrados) siguiente.delete(id)
      } else {
        for (const id of idsFiltrados) siguiente.add(id)
      }
      return siguiente
    })
  }

  const toggleUna = (id: number) => {
    setSeleccionados((prev) => {
      const siguiente = new Set(prev)
      if (siguiente.has(id)) {
        siguiente.delete(id)
      } else {
        siguiente.add(id)
      }
      return siguiente
    })
  }

  const copiasParaImprimir = useMemo(
    () => copias.filter((c) => seleccionados.has(c.id)),
    [copias, seleccionados],
  )

  const vista = usePaginas(copiasParaImprimir)
  // En pantalla se dibuja una página; en el papel, todas las elegidas.
  const etiquetas = imprimiendo ? copiasParaImprimir : vista.visibles

  const imprimir = () => {
    window.print()
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Etiquetas para libros"
        descripcion="Genera códigos de barras Code 128 y QR para pegar en los ejemplares."
      />

      {isError && (
        <Alert>
          No se pudieron cargar los ejemplares. Revisa tu conexión e intenta de nuevo.
        </Alert>
      )}

      {isLoading && (
        <div className="print:hidden">
          <IndicadorCarga
            mensaje="Cargando ejemplares para etiquetas…"
            subtexto="Generando vistas de códigos de barra y QR."
          />
        </div>
      )}

      {!isLoading && (
        <>
          {/* Controles de búsqueda, formato e impresión */}
          <FiltrosEtiquetas
            busqueda={busqueda}
            onBusquedaChange={setBusqueda}
            formato={formato}
            onFormatoChange={setFormato}
            totalFiltradas={copiasFiltradas.length}
            totalSeleccionadas={seleccionados.size}
            todasSeleccionadas={todasSeleccionadas}
            onToggleTodas={toggleTodas}
            onImprimir={imprimir}
          />

          {/* Selector de modo: Lista para marcar vs Vista previa de etiquetas */}
          <Pestanas
            etiqueta="Lista o vista previa"
            pestanas={[
              { id: 'lista', titulo: 'Lista de ejemplares', icono: ListChecks },
              {
                id: 'vista-previa',
                titulo: `Vista previa de etiquetas (${seleccionados.size})`,
                icono: Eye,
                deshabilitada: seleccionados.size === 0,
              },
            ]}
            activa={vistaPrevia ? 'vista-previa' : 'lista'}
            onCambiar={(id) => setVistaPrevia(id === 'vista-previa')}
          />

          {/* Vista 1: Lista seleccionable (oculta al imprimir) */}
          {!vistaPrevia && (
            <section className="print:hidden">
              {copiasFiltradas.length === 0 ? (
                <SinResultados titulo="No se encontraron ejemplares con ese criterio" />
              ) : (
                <Tabla
                  columnas={[
                    <input
                      key="todos"
                      type="checkbox"
                      checked={todasSeleccionadas}
                      onChange={toggleTodas}
                      aria-label="Seleccionar todos los ejemplares encontrados"
                    />,
                    'Código',
                    'Título del material',
                    'Tipo',
                    'Ubicación',
                  ]}
                  anchoMinimo="min-w-200"
                >
                  <tbody>
                    {visibles.map((copia) => {
                      const seleccionada = seleccionados.has(copia.id)
                      return (
                        <tr
                          key={copia.id}
                          className={cn(
                            'hover:bg-papel cursor-pointer',
                            seleccionada && 'bg-papel',
                          )}
                          onClick={() => toggleUna(copia.id)}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={seleccionada}
                              onChange={() => toggleUna(copia.id)}
                              aria-label={`Seleccionar ejemplar ${copia.codigo}`}
                            />
                          </td>
                          <td className="font-mono font-bold whitespace-nowrap">
                            {copia.codigo}
                          </td>
                          <td className="font-bold">{copia.titulo}</td>
                          <td>{copia.tipo}</td>
                          <td>{copia.ubicacion ?? '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Tabla>
              )}
              <div className="mt-4">
                <Paginacion
                  pagina={pagina}
                  paginas={paginas}
                  onCambiar={setPagina}
                  etiqueta="Páginas de ejemplares"
                />
              </div>
            </section>
          )}

          {/* Vista 2: cuadrícula de etiquetas, en la vista previa y al imprimir */}
          {(vistaPrevia || imprimiendo) && (
            <section className="space-y-4">
              <div className="flex items-center justify-between print:hidden">
                <h2 className="text-xl font-bold">
                  Hojas de impresión ({copiasParaImprimir.length} etiquetas listas)
                </h2>
                <Button icono={Printer} type="button" onClick={imprimir}>
                  Mandar a imprimir
                </Button>
              </div>

              {copiasParaImprimir.length === 0 ? (
                <div className="print:hidden">
                  <SinResultados titulo="Todavía no elegiste etiquetas">
                    Selecciona al menos un ejemplar en la lista para ver sus etiquetas.
                  </SinResultados>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3 print:gap-3 print:p-0">
                  {etiquetas.map((copia) => (
                    <EtiquetaImprimible key={copia.id} copia={copia} formato={formato} />
                  ))}
                </div>
              )}
              <div className="print:hidden">
                <Paginacion
                  pagina={vista.pagina}
                  paginas={vista.paginas}
                  onCambiar={vista.setPagina}
                  etiqueta="Páginas de la vista previa"
                />
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
