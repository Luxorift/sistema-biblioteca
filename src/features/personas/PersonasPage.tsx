import {
  Check,
  FileCheck,
  FileSpreadsheet,
  GraduationCap,
  IdCard,
  Printer,
  Search,
  UserPlus,
} from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonLimpiarFiltros } from '@/components/ui/BotonLimpiarFiltros'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { AccesosRapidos } from '@/components/ui/AccesosRapidos'
import { Paginacion } from '@/components/ui/Paginacion'
import { Pestanas, type Pestana } from '@/components/ui/Pestanas'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { EditarPersonaDialog } from './components/EditarPersonaDialog'
import { FiltroSalon } from './components/FiltroSalon'
import { FormularioPersona } from './components/FormularioPersona'
import { NuevoTipoPersonaDialog } from './components/NuevoTipoPersonaDialog'
import { TablaPersonas } from './components/TablaPersonas'
import { esquemaPersona, type FormularioPersona as DatosFormulario } from './schemas'
import { PERSONAS_POR_PAGINA, todosLosSalones, type Persona } from './types'
import { useCrearPersona, usePersonas, useTiposPersona } from './usePersonas'

type TabPersonas = 'buscar' | 'registrar'

const pestanas: Pestana<TabPersonas>[] = [
  { id: 'buscar', titulo: 'Buscar personas', icono: Search },
  { id: 'registrar', titulo: 'Registrar persona', icono: UserPlus },
]

export function PersonasPage() {
  const [parametros, setParametros] = useSearchParams()
  const tab: TabPersonas = parametros.get('tab') === 'registrar' ? 'registrar' : 'buscar'
  const cambiarTab = (id: TabPersonas) => setParametros({ tab: id }, { replace: true })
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
      grado: null,
      seccion: '',
      celular: '',
    },
  })
  const tipos = useTiposPersona()
  const crearPersona = useCrearPersona()
  const [buscar, setBuscar] = useState('')
  const [tipoFiltro, setTipoFiltro] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')
  const [correoFiltro, setCorreoFiltro] = useState('')
  const [salonFiltro, setSalonFiltro] = useState(todosLosSalones)
  const [confirmar, setConfirmar] = useState<DatosFormulario | null>(null)
  const [nuevoTipo, setNuevoTipo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [personaEditar, setPersonaEditar] = useState<Persona | null>(null)
  const [exitoEdicion, setExitoEdicion] = useState<string | null>(null)
  const [pagina, setPagina] = useState(0)
  const personas = usePersonas({
    buscar,
    tipo: tipoFiltro,
    estado: estadoFiltro,
    correo: correoFiltro,
    ...salonFiltro,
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
    setSalonFiltro(todosLosSalones)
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
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Personas"
        descripcion="Registra a quien recibirá materiales de la biblioteca."
      />
      <Pestanas
        etiqueta="Pestañas de personas"
        pestanas={pestanas}
        activa={tab}
        onCambiar={cambiarTab}
      />
      <AccesosRapidos titulo="También puedes">
        <BotonEnlace icono={IdCard} to="/credenciales">
          Imprimir credenciales de biblioteca
        </BotonEnlace>
        <BotonEnlace icono={FileSpreadsheet} to="/datos?tab=personas">
          Registrar una lista desde Excel
        </BotonEnlace>
        <BotonEnlace icono={GraduationCap} to="/pasar-de-grado">
          Pasar a los alumnos de grado
        </BotonEnlace>
        <BotonEnlace icono={FileCheck} to="/constancia">
          Constancia de no adeudo
        </BotonEnlace>
      </AccesosRapidos>
      {error && (
        <section ref={mensajesRef} tabIndex={-1} className="destino-flujo">
          <Alert>{error}</Alert>
        </section>
      )}
      {exitoEdicion && <Alert variante="exito">{exitoEdicion}</Alert>}
      {tab === 'registrar' && (
        <>
          {personaRegistrada && (
            <Tarjeta
              destacada
              ref={registroRef}
              tabIndex={-1}
              className="destino-flujo"
              aria-label="Persona registrada"
            >
              <h2 className="text-2xl font-bold">Persona registrada correctamente</h2>
              <p>
                {personaRegistrada.nombres} {personaRegistrada.apellidoPaterno} ya tiene
                el código <strong>{personaRegistrada.codigo}</strong>.
              </p>
              <p>
                Siguiente paso: imprime su credencial para atenderla con el lector de
                códigos.
              </p>
              <BotonEnlace
                icono={Printer}
                to={`/credenciales?codigo=${personaRegistrada.codigo}`}
              >
                Ver e imprimir su credencial
              </BotonEnlace>
            </Tarjeta>
          )}
          <Tarjeta>
            <h2 className="text-2xl font-bold">Registrar persona</h2>
            <FormularioPersona
              formulario={formulario}
              tipos={tipos.data ?? []}
              guardando={crearPersona.isPending}
              onNuevoTipo={() => setNuevoTipo(true)}
              onEnviar={setConfirmar}
            />
          </Tarjeta>
        </>
      )}
      {tab === 'buscar' && (
        <>
          <Tarjeta>
            <h2 className="text-2xl font-bold">Buscar personas</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
              <FiltroSalon
                salon={salonFiltro}
                onCambiar={(salon) => {
                  setPagina(0)
                  setSalonFiltro(salon)
                }}
              />
            </div>
            <BotonLimpiarFiltros onClick={limpiarFiltros} />
          </Tarjeta>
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
            {personas.isSuccess && (
              <p className="text-tinta-suave" aria-live="polite">
                {total} {total === 1 ? 'persona encontrada' : 'personas encontradas'}.
              </p>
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
                <SinResultados titulo="No hay personas registradas con ese dato">
                  <p>
                    Prueba con otro nombre, limpia los filtros o registra a la persona.
                  </p>
                  <Button icono={UserPlus} onClick={() => cambiarTab('registrar')}>
                    Registrar persona
                  </Button>
                </SinResultados>
              ))}
            <Paginacion
              pagina={pagina}
              paginas={Math.ceil(total / PERSONAS_POR_PAGINA)}
              onCambiar={setPagina}
              etiqueta="Páginas de personas"
            />
          </section>
        </>
      )}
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
              <Button icono={Check} onClick={() => void guardar(confirmar)}>
                Sí, guardar
              </Button>
              <Button variante="secundario" onClick={() => setConfirmar(null)}>
                Seguir revisando
              </Button>
            </div>
          </div>
        )}
      </Dialog>
      {nuevoTipo && (
        <NuevoTipoPersonaDialog
          onCerrar={() => setNuevoTipo(false)}
          onCreado={(tipoId) => formulario.setValue('tipoPersonaId', tipoId)}
        />
      )}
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
