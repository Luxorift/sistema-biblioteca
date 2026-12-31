import { BookCopy, BookUp, Circle, CircleCheck, UserPlus } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { DatoSecundario } from '@/components/ui/DatoSecundario'
import { Paginacion } from '@/components/ui/Paginacion'
import { PasosFlujo } from '@/components/ui/PasosFlujo'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { useAtenderEscaneo } from '@/features/lector'
import { AvisoReservas } from '@/features/reservas'
import { fechaBiblioteca } from '@/lib/fechas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { coincide, normalizarTexto } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { AvisoAtrasos } from './components/AvisoAtrasos'
import { FormularioPrestamo } from './components/FormularioPrestamo'
import { ResumenPrestamo } from './components/ResumenPrestamo'
import { esquemaPrestamo, type FormularioPrestamo as DatosFormulario } from './schemas'
import type {
  CopiaDisponible,
  MaterialPrestable,
  PersonaPrestataria,
  PrestamoConfirmado,
} from './types'
import {
  useMaterialesPrestables,
  usePersonasActivas,
  useRegistrarPrestamo,
} from './usePrestamos'

// La base usa este código cuando el préstamo incumple una regla que fijó la biblioteca;
// su mensaje ya está escrito para el bibliotecario.
const REGLA_DE_PRESTAMO = 'BL001'

interface PrestarPageProps {
  personaInicial?: PersonaPrestataria
  /** Etiqueta de la copia escaneada que se va a prestar. */
  codigoInicial?: string
}

const buscarPorCopia = (materiales: MaterialPrestable[], codigo?: string) =>
  materiales.find((material) => material.copias.some((copia) => copia.codigo === codigo))

export function PrestarPage(props: PrestarPageProps) {
  const materiales = useMaterialesPrestables()
  const personas = usePersonasActivas()
  // Una vez abierto, el formulario se conserva aunque las listas se actualicen.
  const [abierto, setAbierto] = useState(false)
  const actualizandoCopia =
    props.codigoInicial &&
    materiales.isFetching &&
    !buscarPorCopia(materiales.data ?? [], props.codigoInicial)
  if (!abierto && !materiales.isLoading && !personas.isLoading && !actualizandoCopia)
    setAbierto(true)

  if (!abierto)
    return (
      <IndicadorCarga
        mensaje="Cargando materiales y personas…"
        subtexto="Obteniendo la lista de copias disponibles y las personas autorizadas."
      />
    )
  return <NuevoPrestamo {...props} />
}

function NuevoPrestamo({ personaInicial, codigoInicial }: PrestarPageProps) {
  const materialesRef = useRef<HTMLElement>(null)
  const personasRef = useRef<HTMLElement>(null)
  const copiasRef = useRef<HTMLElement>(null)
  const fechasRef = useRef<HTMLElement>(null)
  const resultadoRef = useRef<HTMLElement>(null)
  const mensajesRef = useRef<HTMLElement>(null)
  const hoy = fechaBiblioteca()
  const materiales = useMaterialesPrestables()
  const personas = usePersonasActivas()
  const registrar = useRegistrarPrestamo()
  const [materialSeleccionado, setMaterialSeleccionado] = useState(
    () => buscarPorCopia(materiales.data ?? [], codigoInicial) ?? null,
  )
  const [copiasSeleccionadas, setCopiasSeleccionadas] = useState<CopiaDisponible[]>(
    () =>
      materialSeleccionado?.copias.filter((copia) => copia.codigo === codigoInicial) ??
      [],
  )
  const formulario = useForm<DatosFormulario>({
    resolver: zodResolver(esquemaPrestamo),
    defaultValues: {
      ejemplarIds: copiasSeleccionadas.map((copia) => copia.id),
      cantidad: 1,
      personaId: personaInicial?.id ?? 0,
      fechaPrestamo: hoy,
      tieneFechaLimite: false,
      fechaLimite: '',
    },
  })
  const [filtroMaterial, setFiltroMaterial] = useState('')
  const [filtroPersona, setFiltroPersona] = useState('')
  const [personaSeleccionada, setPersonaSeleccionada] =
    useState<PersonaPrestataria | null>(personaInicial ?? null)
  const [confirmar, setConfirmar] = useState<DatosFormulario | null>(null)
  const [error, setError] = useState<string | null>(
    codigoInicial && !materialSeleccionado
      ? `La copia ${codigoInicial} ya no está disponible. Elige otro material.`
      : null,
  )
  const [resumen, setResumen] = useState<PrestamoConfirmado | null>(null)
  const cantidad = useWatch({ control: formulario.control, name: 'cantidad' })
  const copiasCompletas =
    copiasSeleccionadas.length > 0 && copiasSeleccionadas.length === cantidad
  const pasoActual = !materialSeleccionado
    ? 0
    : !personaSeleccionada
      ? 1
      : !copiasCompletas
        ? 2
        : 3
  const siguientes = [
    'Elige el material que vas a prestar.',
    'Elige a la persona que recibirá el material.',
    'Indica la cantidad y elige los códigos de las copias.',
    'Revisa las fechas y pulsa Revisar préstamo.',
  ]
  const materialesFiltrados = useMemo(
    () =>
      (materiales.data ?? []).filter((material) =>
        coincide(
          `${material.titulo} ${material.autores.join(' ')} ${material.editorial ?? ''} ${material.tipo} ${material.anio ?? ''} ${material.copias.map((copia) => copia.codigo).join(' ')}`,
          filtroMaterial,
        ),
      ),
    [materiales.data, filtroMaterial],
  )
  const personasFiltradas = useMemo(
    () =>
      (personas.data ?? []).filter((persona) =>
        coincide(
          `${persona.nombreCompleto} ${persona.dni} ${persona.tipo}`,
          filtroPersona,
        ),
      ),
    [personas.data, filtroPersona],
  )
  const paginaMateriales = usePaginas(materialesFiltrados)
  const paginaPersonas = usePaginas(personasFiltradas)
  // Guarda lo elegido y lleva al primer paso que falte.
  const elegir = (
    material: MaterialPrestable | null,
    copias: CopiaDisponible[],
    persona: PersonaPrestataria | null,
  ) => {
    setError(null)
    setMaterialSeleccionado(material)
    setCopiasSeleccionadas(copias)
    setPersonaSeleccionada(persona)
    formulario.setValue(
      'ejemplarIds',
      copias.map((copia) => copia.id),
    )
    formulario.setValue('personaId', persona?.id ?? 0, {
      shouldValidate: Boolean(persona),
    })
    const completas =
      copias.length > 0 && copias.length === formulario.getValues('cantidad')
    irAlPaso(
      !material
        ? materialesRef
        : !persona
          ? personasRef
          : completas
            ? fechasRef
            : copiasRef,
    )
  }
  const elegirMaterial = (material: MaterialPrestable) => {
    if (materialSeleccionado?.id === material.id) {
      irAlPaso(personaSeleccionada ? copiasRef : personasRef)
      return
    }
    // Si se escribió el código de una copia, esa es la copia que se va a entregar.
    const escrita = material.copias.filter(
      (copia) => normalizarTexto(copia.codigo) === normalizarTexto(filtroMaterial),
    )
    elegir(material, escrita, personaSeleccionada)
  }
  const guardar = async (datos: DatosFormulario) => {
    if (!copiasSeleccionadas.length || !personaSeleccionada) {
      setError('Elige una copia y una persona antes de continuar.')
      setConfirmar(null)
      irAlPaso(mensajesRef)
      return
    }
    setError(null)
    try {
      setResumen(
        await registrar.mutateAsync({
          datos,
          copias: copiasSeleccionadas,
          persona: personaSeleccionada,
        }),
      )
      setConfirmar(null)
      irAlPaso(resultadoRef)
    } catch (causa) {
      // Un código indica que la base rechazó el préstamo; sin él, falló la conexión.
      const { code: codigo, message: mensaje } = causa as {
        code?: string
        message: string
      }
      const rechazado = Boolean(codigo)
      const incumpleRegla = codigo === REGLA_DE_PRESTAMO
      if (rechazado && !incumpleRegla) {
        setMaterialSeleccionado(null)
        setCopiasSeleccionadas([])
        formulario.setValue('ejemplarIds', [])
        void materiales.refetch()
        void personas.refetch()
      }
      setError(
        incumpleRegla
          ? mensaje
          : rechazado
            ? 'No se pudo registrar el préstamo: una copia o la persona ya no está disponible. Actualizamos las listas; elige el material de nuevo.'
            : 'No se pudo registrar el préstamo. Revisa tu conexión e intenta de nuevo.',
      )
      setConfirmar(null)
      irAlPaso(mensajesRef)
    }
  }
  const vaciar = () => {
    formulario.reset({
      ejemplarIds: [],
      cantidad: 1,
      personaId: 0,
      fechaPrestamo: hoy,
      tieneFechaLimite: false,
      fechaLimite: '',
    })
    setMaterialSeleccionado(null)
    setCopiasSeleccionadas([])
    setPersonaSeleccionada(null)
    setResumen(null)
  }
  // Escanear un libro o una credencial los elige aquí mismo, en cualquier orden.
  useAtenderEscaneo(({ tipo, codigo }) => {
    // Con un préstamo recién registrado, lo que se escanea empieza el siguiente.
    const material = resumen ? null : materialSeleccionado
    const copias = resumen ? [] : copiasSeleccionadas
    const persona = resumen ? null : personaSeleccionada

    if (tipo === 'persona') {
      const escaneada = personas.data?.find((fila) => fila.codigo === codigo)
      if (!escaneada) {
        void personas.refetch()
        return false
      }
      if (resumen) vaciar()
      elegir(material, copias, escaneada)
      return true
    }

    const escaneado = buscarPorCopia(materiales.data ?? [], codigo)
    if (!escaneado) {
      void materiales.refetch()
      return false
    }
    if (material && material.id !== escaneado.id) {
      setError(
        `${codigo} es de «${escaneado.titulo}» y ya elegiste «${material.titulo}». Registra primero este préstamo o quita el material elegido.`,
      )
      irAlPaso(mensajesRef)
      return true
    }
    if (resumen) vaciar()
    const nuevas = [
      ...copias.filter((copia) => copia.codigo !== codigo),
      ...escaneado.copias.filter((copia) => copia.codigo === codigo),
    ]
    formulario.setValue(
      'cantidad',
      Math.max(nuevas.length, formulario.getValues('cantidad')),
    )
    elegir(escaneado, nuevas, persona)
    return true
  })
  if (resumen)
    return (
      <section ref={resultadoRef} tabIndex={-1} className="destino-flujo">
        <ResumenPrestamo
          prestamo={resumen}
          onOtro={() => {
            vaciar()
            irAlPaso(materialesRef)
          }}
        />
      </section>
    )
  return (
    <div className="space-y-6">
      <PasosFlujo
        pasoActual={pasoActual}
        siguiente={siguientes[pasoActual]}
        pasos={[
          {
            titulo: 'Material',
            completado: Boolean(materialSeleccionado),
            onIr: () => irAlPaso(materialesRef),
          },
          {
            titulo: 'Persona',
            completado: Boolean(personaSeleccionada),
            onIr: () => irAlPaso(personasRef),
          },
          {
            titulo: 'Copias',
            completado: copiasCompletas,
            habilitado: Boolean(materialSeleccionado),
            onIr: () => irAlPaso(copiasRef),
          },
          {
            titulo: 'Fechas y revisión',
            completado: false,
            habilitado: copiasCompletas && Boolean(personaSeleccionada),
            onIr: () => irAlPaso(fechasRef),
          },
        ]}
      />
      {error && (
        <section ref={mensajesRef} tabIndex={-1} className="destino-flujo">
          <Alert>{error}</Alert>
        </section>
      )}
      {(materiales.isError || personas.isError) && (
        <Alert>
          No se pudieron cargar materiales o personas. Recarga la página e intenta de
          nuevo.
        </Alert>
      )}
      <section
        ref={materialesRef}
        tabIndex={-1}
        className="destino-flujo space-y-4"
        aria-label="Elegir material"
      >
        <h2 className="text-2xl font-bold">1. Materiales disponibles</h2>
        <TextField
          label="Filtrar materiales"
          value={filtroMaterial}
          onChange={(evento) => setFiltroMaterial(evento.target.value)}
          placeholder="Escanea la etiqueta BIB- o escribe título, autor, editorial, tipo o año"
        />
        {materialesFiltrados.length > 0 ? (
          <Tabla
            columnas={['Título', 'Autor', 'Editorial', 'Disponibles', 'Acción']}
            anchoMinimo="min-w-[900px]"
            accionesFijas
          >
            <tbody>
              {paginaMateriales.visibles.map((material) => (
                <tr key={material.id}>
                  <td className="font-bold">
                    {material.titulo}
                    <DatoSecundario>{material.tipo}</DatoSecundario>
                  </td>
                  <td>{material.autores.join(', ') || '—'}</td>
                  <td>
                    {material.editorial ?? '—'}
                    <DatoSecundario>{material.anio}</DatoSecundario>
                  </td>
                  <td>
                    {material.copias.length} de {material.cantidadCopias}
                  </td>
                  <td>
                    <Button
                      variante={
                        materialSeleccionado?.id === material.id
                          ? 'primario'
                          : 'secundario'
                      }
                      icono={
                        materialSeleccionado?.id === material.id ? CircleCheck : Circle
                      }
                      aria-pressed={materialSeleccionado?.id === material.id}
                      onClick={() => elegirMaterial(material)}
                    >
                      {materialSeleccionado?.id === material.id
                        ? 'Material elegido'
                        : 'Elegir este material'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        ) : (
          <SinResultados titulo="No hay materiales disponibles con ese filtro">
            <BotonEnlace icono={BookCopy} to="/materiales">
              Revisar el inventario
            </BotonEnlace>
          </SinResultados>
        )}
        <Paginacion
          pagina={paginaMateriales.pagina}
          paginas={paginaMateriales.paginas}
          onCambiar={paginaMateriales.setPagina}
          etiqueta="Páginas de materiales"
        />
      </section>
      <section
        ref={personasRef}
        tabIndex={-1}
        className="destino-flujo space-y-4"
        aria-label="Elegir persona"
      >
        <h2 className="text-2xl font-bold">2. Personas registradas</h2>
        {materialSeleccionado && (
          <p className="text-tinta-suave">
            Material elegido: <strong>{materialSeleccionado.titulo}</strong>. Ahora
            selecciona quién lo recibirá.
          </p>
        )}
        {personaSeleccionada && (
          <AvisoAtrasos codigoPersona={personaSeleccionada.codigo} />
        )}
        {materialSeleccionado && (
          <AvisoReservas
            materialId={materialSeleccionado.id}
            personaId={personaSeleccionada?.id}
            disponibles={materialSeleccionado.copias.length}
          />
        )}
        <TextField
          label="Filtrar personas"
          value={filtroPersona}
          onChange={(evento) => setFiltroPersona(evento.target.value)}
          placeholder="Nombre, DNI o tipo"
        />
        {personasFiltradas.length > 0 ? (
          <Tabla
            columnas={['Persona', 'DNI', 'Tipo', 'Acción']}
            anchoMinimo="min-w-160"
            accionesFijas
          >
            <tbody>
              {paginaPersonas.visibles.map((persona) => (
                <tr key={persona.id}>
                  <td className="font-bold">{persona.nombreCompleto}</td>
                  <td>{persona.dni}</td>
                  <td>{persona.tipo}</td>
                  <td>
                    <Button
                      variante={
                        personaSeleccionada?.id === persona.id ? 'primario' : 'secundario'
                      }
                      icono={
                        personaSeleccionada?.id === persona.id ? CircleCheck : Circle
                      }
                      aria-pressed={personaSeleccionada?.id === persona.id}
                      onClick={() =>
                        elegir(materialSeleccionado, copiasSeleccionadas, persona)
                      }
                    >
                      {personaSeleccionada?.id === persona.id
                        ? 'Persona elegida'
                        : 'Elegir esta persona'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        ) : (
          <SinResultados titulo="No se encontraron personas activas con ese dato">
            <BotonEnlace icono={UserPlus} to="/personas">
              Registrar o revisar personas
            </BotonEnlace>
          </SinResultados>
        )}
        <Paginacion
          pagina={paginaPersonas.pagina}
          paginas={paginaPersonas.paginas}
          onCambiar={paginaPersonas.setPagina}
          etiqueta="Páginas de personas"
        />
      </section>
      <Tarjeta>
        <FormularioPrestamo
          referenciaCopias={copiasRef}
          referenciaFechas={fechasRef}
          onInvalido={() =>
            irAlPaso(
              !materialSeleccionado
                ? materialesRef
                : !personaSeleccionada
                  ? personasRef
                  : !copiasCompletas
                    ? copiasRef
                    : fechasRef,
            )
          }
          formulario={formulario}
          copias={materialSeleccionado?.copias ?? []}
          copiasSeleccionadas={copiasSeleccionadas}
          personaSeleccionada={personaSeleccionada}
          onAlternarCopia={(copia) => {
            const yaSeleccionada = copiasSeleccionadas.some(
              (fila) => fila.id === copia.id,
            )
            const nuevas = yaSeleccionada
              ? copiasSeleccionadas.filter((fila) => fila.id !== copia.id)
              : [...copiasSeleccionadas, copia]
            setCopiasSeleccionadas(nuevas)
            formulario.setValue(
              'ejemplarIds',
              nuevas.map((fila) => fila.id),
              { shouldValidate: true },
            )
            if (!yaSeleccionada && nuevas.length === formulario.getValues('cantidad'))
              irAlPaso(personaSeleccionada ? fechasRef : personasRef)
          }}
          onQuitarMaterial={() => {
            setMaterialSeleccionado(null)
            setCopiasSeleccionadas([])
            formulario.setValue('ejemplarIds', [], { shouldValidate: true })
            irAlPaso(materialesRef)
          }}
          onQuitarPersona={() => {
            setPersonaSeleccionada(null)
            formulario.setValue('personaId', 0, { shouldValidate: true })
            irAlPaso(personasRef)
          }}
          onEnviar={setConfirmar}
          guardando={registrar.isPending}
        />
      </Tarjeta>
      <Dialog
        abierto={Boolean(confirmar)}
        titulo="Confirmar préstamo"
        onCerrar={() => setConfirmar(null)}
      >
        {confirmar && (
          <div className="space-y-5">
            <p>
              Vas a prestar {copiasSeleccionadas.length}{' '}
              {copiasSeleccionadas.length === 1 ? 'copia' : 'copias'} de{' '}
              <strong>{materialSeleccionado?.titulo}</strong> a{' '}
              <strong>{personaSeleccionada?.nombreCompleto}</strong>. Revisa estos datos
              antes de confirmar.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                icono={BookUp}
                disabled={registrar.isPending}
                onClick={() => void guardar(confirmar)}
              >
                Sí, registrar préstamo
              </Button>
              <Button variante="secundario" onClick={() => setConfirmar(null)}>
                Seguir revisando
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
