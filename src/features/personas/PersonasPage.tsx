import { ArrowLeft, RotateCcw } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { IndicadorCarga } from '@/components/feedback'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import { EditarPersonaDialog } from './components/EditarPersonaDialog'
import { FormularioPersona } from './components/FormularioPersona'
import { TablaPersonas } from './components/TablaPersonas'
import { esquemaPersona, type FormularioPersona as DatosFormulario } from './schemas'
import type { Persona } from './types'
import {
  useCrearPersona,
  useCrearTipoPersona,
  usePersonas,
  useTiposPersona,
} from './usePersonas'

export function PersonasPage() {
  const registroRef = useRef<HTMLElement>(null)
  const mensajesRef = useRef<HTMLElement>(null)
  const resultadosRef = useRef<HTMLElement>(null)
  const [personaRegistrada, setPersonaRegistrada] = useState<Persona | null>(null)
  const formulario = useForm<DatosFormulario>({
    resolver: zodResolver(esquemaPersona),
    defaultValues: {
      tipoPersonaId: 0,
      nombres: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      dni: '',
      correo: '',
    },
  })
  const tipos = useTiposPersona()
  const crearPersona = useCrearPersona()
  const crearTipo = useCrearTipoPersona()
  const [buscar, setBuscar] = useState('')
  const [tipoFiltro, setTipoFiltro] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')
  const [correoFiltro, setCorreoFiltro] = useState('')
  const [confirmar, setConfirmar] = useState<DatosFormulario | null>(null)
  const [nuevoTipo, setNuevoTipo] = useState(false)
  const [nombreTipo, setNombreTipo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [personaEditar, setPersonaEditar] = useState<Persona | null>(null)
  const [exitoEdicion, setExitoEdicion] = useState<string | null>(null)
  const [pagina, setPagina] = useState(0)
  const personas = usePersonas({
    buscar,
    tipo: tipoFiltro,
    estado: estadoFiltro,
    correo: correoFiltro,
    pagina,
  })
  const filtradas = personas.data?.personas ?? []
  const total = personas.data?.total ?? 0
  const limpiarFiltros = () => {
    setPagina(0)
    setBuscar('')
    setTipoFiltro('')
    setEstadoFiltro('')
    setCorreoFiltro('')
  }
  const guardar = async (datos: DatosFormulario) => {
    setError(null)
    try {
      const nuevaPersona = await crearPersona.mutateAsync(datos)
      setPersonaRegistrada(nuevaPersona)
      setPagina(0)
      formulario.reset()
      setConfirmar(null)
      irAlPaso(registroRef)
    } catch {
      setError(
        'No se pudo guardar. Revisa que el DNI no esté registrado e intenta de nuevo.',
      )
      setConfirmar(null)
      irAlPaso(mensajesRef)
    }
  }
  const guardarTipo = async () => {
    setError(null)
    try {
      if (!nombreTipo.trim()) {
        setError('Escribe el tipo de persona.')
        return
      }
      const tipo = await crearTipo.mutateAsync(nombreTipo)
      formulario.setValue('tipoPersonaId', tipo.id)
      setNombreTipo('')
      setNuevoTipo(false)
    } catch {
      setError('No se pudo guardar el tipo. Puede que ya exista.')
    }
  }
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Personas</h1>
          <p className="text-tinta-suave text-xl">
            Registra a quien recibirá materiales de la biblioteca.
          </p>
        </div>
        <Link
          to="/"
          className="border-borde hover:bg-papel inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 bg-white px-5 text-lg font-bold transition-all active:scale-[0.98]"
        >
          <ArrowLeft aria-hidden size={20} />
          Volver al inicio
        </Link>
      </div>
      <div className="flex flex-wrap gap-x-8">
        <Link
          to="/credenciales"
          className="text-primario inline-flex min-h-12 items-center font-bold underline"
        >
          Imprimir credenciales de biblioteca
        </Link>
        <Link
          to="/datos?tab=personas"
          className="text-primario inline-flex min-h-12 items-center font-bold underline"
        >
          Registrar una lista desde Excel
        </Link>
      </div>
      {error && (
        <section ref={mensajesRef} tabIndex={-1} className="destino-flujo">
          <Alert>{error}</Alert>
        </section>
      )}
      {exitoEdicion && <Alert variante="exito">{exitoEdicion}</Alert>}
      <section className="border-borde space-y-5 rounded-2xl border-2 bg-white p-5">
        <h2 className="text-2xl font-bold">Registrar persona</h2>
        <FormularioPersona
          formulario={formulario}
          tipos={tipos.data ?? []}
          guardando={crearPersona.isPending}
          onNuevoTipo={() => setNuevoTipo(true)}
          onEnviar={setConfirmar}
        />
      </section>
      {personaRegistrada && (
        <section
          ref={registroRef}
          tabIndex={-1}
          className="destino-flujo border-primario space-y-3 rounded-2xl border-2 bg-white p-5"
          aria-label="Persona registrada"
        >
          <h2 className="text-2xl font-bold">Persona registrada correctamente</h2>
          <p>
            {personaRegistrada.nombres} {personaRegistrada.apellidoPaterno} ya tiene el
            código <strong>{personaRegistrada.codigo}</strong>.
          </p>
          <p>
            Siguiente paso: imprime su credencial para atenderla con el lector de códigos.
          </p>
          <Link
            className="text-primario inline-flex min-h-12 items-center font-bold underline"
            to={`/credenciales?codigo=${personaRegistrada.codigo}`}
          >
            Ver e imprimir su credencial
          </Link>
        </section>
      )}
      <section className="border-borde space-y-5 rounded-2xl border-2 bg-white p-5">
        <h2 className="text-2xl font-bold">Buscar personas</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <TextField
            label="Nombre, DNI, correo o credencial"
            value={buscar}
            onChange={(evento) => {
              setPagina(0)
              setBuscar(evento.target.value)
            }}
            placeholder="Escribe un dato"
          />
          <Select
            label="Tipo de persona"
            value={tipoFiltro}
            onChange={(evento) => {
              setPagina(0)
              setTipoFiltro(evento.target.value)
            }}
          >
            <option value="">Todos los tipos</option>
            {(tipos.data ?? []).map((tipo) => (
              <option key={tipo.id} value={tipo.id}>
                {tipo.nombre}
              </option>
            ))}
          </Select>
          <Select
            label="Estado"
            value={estadoFiltro}
            onChange={(evento) => {
              setPagina(0)
              setEstadoFiltro(evento.target.value)
            }}
          >
            <option value="">Todos los estados</option>
            <option value="activo">Activas</option>
            <option value="inactivo">Inactivas</option>
          </Select>
          <Select
            label="Correo"
            value={correoFiltro}
            onChange={(evento) => {
              setPagina(0)
              setCorreoFiltro(evento.target.value)
            }}
          >
            <option value="">Con o sin correo</option>
            <option value="con-correo">Con correo</option>
            <option value="sin-correo">Sin correo</option>
          </Select>
        </div>
        <Button variante="secundario" onClick={limpiarFiltros}>
          <RotateCcw aria-hidden size={18} />
          Limpiar filtros
        </Button>
      </section>
      <section
        ref={resultadosRef}
        tabIndex={-1}
        className="destino-flujo space-y-4"
        aria-label="Resultados de personas"
      >
        {personas.isLoading && (
          <IndicadorCarga
            mensaje="Cargando personas registradas…"
            subtexto="Consultando docentes, alumnos y personal de la escuela."
          />
        )}
        {personas.isError && (
          <Alert>
            No se pudieron cargar las personas. Recarga la página e intenta de nuevo.
          </Alert>
        )}
        {personas.isSuccess &&
          (filtradas.length ? (
            <TablaPersonas
              personas={filtradas}
              onEditar={(persona) => {
                setExitoEdicion(null)
                setPersonaEditar(persona)
              }}
            />
          ) : (
            <p className="border-borde rounded-xl border-2 bg-white p-4">
              No hay personas registradas con ese dato.
            </p>
          ))}
        {personas.isSuccess && (
          <div
            className="flex flex-wrap items-center gap-4"
            aria-label="Paginación de personas"
          >
            <Button
              variante="secundario"
              disabled={pagina === 0}
              onClick={() => setPagina(pagina - 1)}
            >
              Anterior
            </Button>
            <p aria-live="polite">
              Página {pagina + 1} de {Math.max(1, Math.ceil(total / 25))} · {total}{' '}
              personas
            </p>
            <Button
              variante="secundario"
              disabled={(pagina + 1) * 25 >= total}
              onClick={() => setPagina(pagina + 1)}
            >
              Siguiente
            </Button>
          </div>
        )}
      </section>
      <Dialog
        abierto={Boolean(confirmar)}
        titulo="Confirmar registro"
        onCerrar={() => setConfirmar(null)}
      >
        {confirmar && (
          <div className="space-y-5">
            <p>
              Vas a registrar a{' '}
              <strong>
                {confirmar.nombres} {confirmar.apellidoPaterno}
              </strong>{' '}
              con DNI <strong>{confirmar.dni}</strong>.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void guardar(confirmar)}>Sí, guardar</Button>
              <Button variante="secundario" onClick={() => setConfirmar(null)}>
                Seguir revisando
              </Button>
            </div>
          </div>
        )}
      </Dialog>
      <Dialog
        abierto={nuevoTipo}
        titulo="Agregar tipo de persona"
        onCerrar={() => setNuevoTipo(false)}
      >
        <div className="space-y-5">
          <TextField
            label="Tipo de persona"
            value={nombreTipo}
            onChange={(evento) => setNombreTipo(evento.target.value)}
            autoFocus
          />
          <Button onClick={() => void guardarTipo()} disabled={crearTipo.isPending}>
            {crearTipo.isPending ? 'Guardando…' : 'Guardar tipo'}
          </Button>
        </div>
      </Dialog>
      <EditarPersonaDialog
        key={personaEditar ? String(personaEditar.id) : 'cerrado'}
        persona={personaEditar}
        abierto={Boolean(personaEditar)}
        tipos={tipos.data ?? []}
        onCerrar={() => setPersonaEditar(null)}
        onGuardado={() => {
          setPagina(0)
          setExitoEdicion('Los datos de la persona se guardaron correctamente.')
          irAlPaso(resultadosRef)
        }}
        onEliminada={() => {
          setPagina(0)
          setPersonaRegistrada(null)
          setExitoEdicion('La persona se eliminó.')
          irAlPaso(resultadosRef)
        }}
      />
    </div>
  )
}
