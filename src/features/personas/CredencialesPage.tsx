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
import { CredencialImprimible } from './components/CredencialImprimible'
import { PERSONAS_POR_PAGINA, type Persona } from './types'
import { usePersonas } from './usePersonas'

export function CredencialesPage() {
  const vistaPreviaRef = useRef<HTMLElement>(null)
  const listaRef = useRef<HTMLElement>(null)
  const [parametros] = useSearchParams()
  const codigoInicial = parametros.get('codigo') ?? ''
  const [buscar, setBuscar] = useState(codigoInicial)
  const [pagina, setPagina] = useState(0)
  const personas = usePersonas({ buscar, tipo: '', estado: '', correo: '', pagina })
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

  const cambiarBusqueda = (texto: string) => {
    setSeleccion(new Map(seleccionadas))
    setPagina(0)
    setBuscar(texto)
  }
  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'persona') return false
    cambiarBusqueda(codigo)
    return true
  })

  const alternar = (persona: Persona) => {
    const nuevas = new Map(seleccionadas)
    if (nuevas.has(persona.id)) nuevas.delete(persona.id)
    else nuevas.set(persona.id, persona)
    setSeleccion(nuevas)
  }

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
          {seleccionadas.size} credenciales seleccionadas. Puedes seguir eligiendo en
          otras páginas y después revisar la vista previa.
        </p>
        <TextField
          label="Buscar por nombre, DNI o código"
          value={buscar}
          onChange={(evento) => cambiarBusqueda(evento.target.value)}
        />
        {personas.isLoading && <IndicadorCarga mensaje="Cargando personas…" />}
        {personas.isError && (
          <Alert>
            No se pudieron cargar las personas. Revisa la conexión e intenta nuevamente.
          </Alert>
        )}
        {personas.isSuccess && (
          <>
            <Button
              variante="secundario"
              onClick={() => {
                const nuevas = new Map(seleccionadas)
                filas.forEach((persona) => nuevas.set(persona.id, persona))
                setSeleccion(nuevas)
              }}
              disabled={filas.length === 0}
            >
              Seleccionar esta página
            </Button>
            {filas.length > 0 ? (
              <ul className="border-borde divide-borde divide-y-2 rounded-2xl border-2 bg-white">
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
          variante="secundario"
          disabled={seleccionadas.size === 0}
          onClick={() => irAlPaso(vistaPreviaRef)}
        >
          Ver vista previa
        </Button>
        <Button disabled={seleccionadas.size === 0} onClick={() => window.print()}>
          Imprimir credenciales ({seleccionadas.size})
        </Button>
        <Button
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
