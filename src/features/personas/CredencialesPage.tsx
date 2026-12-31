import { Eraser, Eye, ListChecks, Printer } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Paginacion } from '@/components/ui/Paginacion'
import { SinResultados } from '@/components/ui/SinResultados'
import { TextField } from '@/components/ui/TextField'
import { useAtenderEscaneo } from '@/features/lector'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { nombreSalon } from '@/lib/salon'
import { obtenerTodasLasPersonas } from './api'
import { CredencialImprimible } from './components/CredencialImprimible'
import { FiltroSalon } from './components/FiltroSalon'
import { PERSONAS_POR_PAGINA, todosLosSalones, type Persona } from './types'
import { usePersonas } from './usePersonas'

// Más credenciales juntas harían muy lenta la vista previa y la impresión.
const MAXIMO_POR_TANDA = 500

export function CredencialesPage() {
  const vistaPreviaRef = useRef<HTMLElement>(null)
  const listaRef = useRef<HTMLElement>(null)
  const [parametros] = useSearchParams()
  const codigoInicial = parametros.get('codigo') ?? ''
  const [buscar, setBuscar] = useState(codigoInicial)
  const [pagina, setPagina] = useState(0)
  const [salon, setSalon] = useState(todosLosSalones)
  const filtros = { buscar, tipo: '', estado: '', correo: '', ...salon }
  const personas = usePersonas({ ...filtros, pagina })
  // Guardamos las personas elegidas para conservar la selección entre páginas.
  const [seleccion, setSeleccion] = useState<Map<number, Persona> | null>(null)
  const filas = personas.data?.personas ?? []
  const seleccionadas =
    seleccion ??
    new Map(
      filas
        .filter((persona) => persona.codigo === codigoInicial)
        .map((persona) => [persona.id, persona]),
    )
  const total = personas.data?.total ?? 0

  const cambiarFiltros = (texto: string, nuevoSalon: typeof salon) => {
    setSeleccion(new Map(seleccionadas))
    setPagina(0)
    setBuscar(texto)
    setSalon(nuevoSalon)
  }
  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'persona') return false
    cambiarFiltros(codigo, todosLosSalones)
    return true
  })

  const alternar = (persona: Persona) => {
    const nuevas = new Map(seleccionadas)
    if (nuevas.has(persona.id)) nuevas.delete(persona.id)
    else nuevas.set(persona.id, persona)
    setSeleccion(nuevas)
  }

  const seleccionar = (nuevas: Persona[]) =>
    setSeleccion(new Map([...seleccionadas, ...nuevas.map((p) => [p.id, p] as const)]))
  const seleccionarTodas = useMutation({
    mutationFn: () => obtenerTodasLasPersonas(filtros),
    onSuccess: seleccionar,
  })

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Credenciales de biblioteca"
        descripcion="Selecciona personas para imprimir sus credenciales con código de barras."
        volverA="/personas"
        textoVolver="Volver a personas"
      />
      <section
        ref={listaRef}
        tabIndex={-1}
        className="destino-flujo space-y-4 print:hidden"
        aria-label="Selección de personas para credenciales"
      >
        <h2 className="text-2xl font-bold">1. Selecciona las personas</h2>
        <p role="status">
          {seleccionadas.size}{' '}
          {seleccionadas.size === 1
            ? 'credencial seleccionada'
            : 'credenciales seleccionadas'}
          . Puedes seguir eligiendo en otras páginas y después revisar la vista previa.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <TextField
            label="Buscar por nombre, DNI o código"
            value={buscar}
            onChange={(evento) => cambiarFiltros(evento.target.value, salon)}
          />
          <FiltroSalon
            salon={salon}
            onCambiar={(nuevo) => cambiarFiltros(buscar, nuevo)}
          />
        </div>
        {personas.isLoading && <IndicadorCarga mensaje="Cargando personas…" />}
        {personas.isError && (
          <Alert>
            No se pudieron cargar las personas. Revisa la conexión e intenta nuevamente.
          </Alert>
        )}
        {personas.isSuccess && (
          <>
            <div className="flex flex-wrap gap-3">
              <Button
                icono={ListChecks}
                variante="secundario"
                onClick={() => seleccionar(filas)}
                disabled={filas.length === 0}
              >
                Seleccionar esta página
              </Button>
              {total > filas.length && total <= MAXIMO_POR_TANDA && (
                <Button
                  icono={ListChecks}
                  variante="secundario"
                  onClick={() => seleccionarTodas.mutate()}
                  disabled={seleccionarTodas.isPending}
                >
                  {seleccionarTodas.isPending
                    ? 'Seleccionando…'
                    : `Seleccionar las ${total} encontradas`}
                </Button>
              )}
            </div>
            {seleccionarTodas.isError && (
              <Alert>No se pudo seleccionar a todas. Revisa la conexión.</Alert>
            )}
            {filas.length > 0 ? (
              <ul className="border-borde divide-borde shadow-tarjeta divide-y rounded-2xl border bg-white">
                {filas.map((persona) => (
                  <li key={persona.id}>
                    <label className="flex min-h-12 cursor-pointer items-center gap-3 p-4">
                      <input
                        type="checkbox"
                        checked={seleccionadas.has(persona.id)}
                        onChange={() => alternar(persona)}
                        aria-label={`Seleccionar ${persona.codigo}`}
                      />
                      <span>
                        {persona.codigo} · {persona.nombres} {persona.apellidoPaterno}{' '}
                        {persona.apellidoMaterno ?? ''} · {persona.tipoPersona}
                        {persona.grado &&
                          ` · ${nombreSalon(persona.grado, persona.seccion)}`}
                        {!persona.activo && ' · Inactiva'}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <SinResultados titulo="No se encontraron personas con ese dato" />
            )}
            <Paginacion
              pagina={pagina}
              paginas={Math.ceil(total / PERSONAS_POR_PAGINA)}
              onCambiar={(nueva) => {
                setPagina(nueva)
                irAlPaso(listaRef)
              }}
              etiqueta="Páginas de personas"
            />
          </>
        )}
      </section>
      <div className="flex flex-wrap items-center gap-4 print:hidden">
        <Button
          icono={Eye}
          variante="secundario"
          disabled={seleccionadas.size === 0}
          onClick={() => irAlPaso(vistaPreviaRef)}
        >
          Ver vista previa
        </Button>
        <Button
          icono={Printer}
          disabled={seleccionadas.size === 0}
          onClick={() => window.print()}
        >
          Imprimir credenciales ({seleccionadas.size})
        </Button>
        <Button
          icono={Eraser}
          variante="secundario"
          disabled={seleccionadas.size === 0}
          onClick={() => setSeleccion(new Map())}
        >
          Limpiar selección
        </Button>
        <p>Imprime al 100 % de escala. Cada credencial mide 85,6 mm de ancho.</p>
      </div>
      <section
        ref={vistaPreviaRef}
        tabIndex={-1}
        className="destino-flujo credenciales-hoja"
        aria-label="Vista previa de credenciales"
      >
        <h2 className="col-span-full text-2xl font-bold print:hidden">
          2. Revisa e imprime las credenciales
        </h2>
        {[...seleccionadas.values()].map((persona) => (
          <CredencialImprimible key={persona.id} persona={persona} />
        ))}
      </section>
    </div>
  )
}
