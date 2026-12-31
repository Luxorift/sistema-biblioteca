import { Check } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { useCatalogo, useEditoriales, useUbicaciones } from '@/features/catalogos'
import { useAtenderIsbn } from '@/features/lector'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { BuscarPorIsbn } from './components/BuscarPorIsbn'
import { CamposCopiasMaterial } from './components/CamposCopiasMaterial'
import { FormularioMaterial } from './components/FormularioMaterial'
import { NuevoCatalogoDialog } from './components/NuevoCatalogoDialog'
import { ResumenExito } from './components/ResumenExito'
import { Similares } from './components/Similares'
import { esquemaMaterial, type FormularioMaterial as DatosFormulario } from './schemas'
import type { MaterialSimilar, ResumenMaterial } from './types'
import { exigirUbicaciones, completarUbicaciones } from './ubicacionesCopias'
import { useDebouncedValue } from './useDebouncedValue'
import {
  useAgregarEjemplares,
  useBuscarIsbn,
  useRegistrarMaterial,
  useSimilares,
} from './useMateriales'

type Dialogo = 'tipos_material' | 'categorias' | 'ubicacion' | null

const fichaVacia: DatosFormulario = {
  titulo: '',
  tipoMaterialId: 0,
  categoriaId: null,
  editorial: '',
  anio: null,
  autores: [],
  isbn: '',
  cantidad: 1,
  ubicacionesIds: [null],
}

export function AgregarMaterialPage() {
  const copiasRef = useRef<HTMLElement>(null)
  const registroRef = useRef<HTMLElement>(null)
  const resultadoRef = useRef<HTMLElement>(null)
  const mensajesRef = useRef<HTMLElement>(null)
  const formulario = useForm<DatosFormulario>({
    resolver: zodResolver(esquemaMaterial),
    defaultValues: fichaVacia,
  })
  const titulo = useWatch({ control: formulario.control, name: 'titulo' })
  const tituloConDemora = useDebouncedValue(titulo)
  const tipos = useCatalogo('tipos_material')
  const categorias = useCatalogo('categorias')
  const ubicaciones = useUbicaciones()
  const editoriales = useEditoriales()
  const similares = useSimilares(tituloConDemora)
  const registrar = useRegistrarMaterial()
  const agregarCopias = useAgregarEjemplares()
  const busquedaIsbn = useBuscarIsbn()
  const [parametros, setParametros] = useSearchParams()
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendiente, setPendiente] = useState<{
    materialId: number
    titulo: string
  } | null>(null)
  const [resumen, setResumen] = useState<ResumenMaterial | null>(null)
  const [datosPorConfirmar, setDatosPorConfirmar] = useState<DatosFormulario | null>(null)
  const cargandoCatalogos =
    tipos.isLoading ||
    categorias.isLoading ||
    ubicaciones.isLoading ||
    editoriales.isLoading
  const errorCatalogos =
    tipos.isError || categorias.isError || ubicaciones.isError || editoriales.isError

  const buscarIsbn = async (isbn: string) => {
    setError(null)
    setPendiente(null)
    setResumen(null)
    // Otro libro es otra ficha, pero suele ser del mismo tipo y del mismo estante.
    const { tipoMaterialId, categoriaId, ubicacionesIds } = formulario.getValues()
    formulario.reset({
      ...fichaVacia,
      tipoMaterialId,
      categoriaId,
      ubicacionesIds: [ubicacionesIds[0] ?? null],
    })
    formulario.setValue('isbn', isbn)
    try {
      const { ficha, libro } = await busquedaIsbn.mutateAsync(isbn)
      if (ficha) {
        setPendiente({ materialId: ficha.id, titulo: ficha.titulo })
        irAlPaso(copiasRef)
      } else if (libro) {
        formulario.setValue('titulo', libro.titulo)
        formulario.setValue('editorial', libro.editorial)
        formulario.setValue('anio', libro.anio)
        formulario.setValue(
          'autores',
          libro.autores.map((nombre) => ({ nombre })),
        )
        irAlPaso(registroRef)
      }
    } catch {
      // El aviso se muestra junto al ISBN.
    }
  }
  useAtenderIsbn((isbn) => void buscarIsbn(isbn))

  // Llega desde la ventana que aparece al escanear una contratapa en otra pantalla.
  const isbnPedido = parametros.get('isbn')
  const atenderPedido = useEffectEvent((isbn: string) => {
    const nuevos = new URLSearchParams(parametros)
    nuevos.delete('isbn')
    setParametros(nuevos, { replace: true })
    void buscarIsbn(isbn)
  })
  useEffect(() => {
    if (!isbnPedido) return
    const espera = window.setTimeout(() => atenderPedido(isbnPedido))
    return () => window.clearTimeout(espera)
  }, [isbnPedido])

  const mensajeIsbn = () => {
    if (busquedaIsbn.isError)
      return {
        variante: 'error' as const,
        texto:
          'No se pudo buscar el libro en internet. Llena la ficha a mano: el ISBN ya quedó escrito.',
      }
    if (!busquedaIsbn.data || busquedaIsbn.data.ficha) return undefined
    return busquedaIsbn.data.libro
      ? {
          variante: 'exito' as const,
          texto:
            'Datos encontrados. Compáralos con el libro, corrige lo que haga falta y elige el tipo y la ubicación.',
        }
      : {
          variante: 'error' as const,
          texto:
            'Ese libro no está en los catálogos de internet. Llena la ficha a mano: el ISBN ya quedó escrito.',
        }
  }

  const crearCopias = async (
    materialId: number,
    ubicacionesIds: number[],
    tituloMaterial: string,
  ) => {
    try {
      const ejemplares = await agregarCopias.mutateAsync({
        materialId,
        ubicacionesIds,
      })
      setResumen({
        materialId,
        titulo: tituloMaterial,
        codigos: ejemplares.map(({ codigo }) => codigo),
      })
      setPendiente(null)
      irAlPaso(resultadoRef)
    } catch {
      setError(
        'No se pudieron agregar las copias. Revisa las ubicaciones y vuelve a intentarlo.',
      )
      irAlPaso(mensajesRef)
    }
  }
  const guardar = async (datos: DatosFormulario) => {
    setError(null)
    try {
      const datosMaterial = {
        ...datos,
        autores: datos.autores.map(({ nombre }) => nombre).filter(Boolean),
      }
      const resultado = await registrar.mutateAsync(datosMaterial)
      if (resultado.yaExistia) {
        setPendiente({
          materialId: resultado.materialId,
          titulo: datos.titulo,
        })
        irAlPaso(copiasRef)
        return
      }
      await crearCopias(
        resultado.materialId,
        exigirUbicaciones(datos.cantidad, datos.ubicacionesIds),
        datos.titulo,
      )
    } catch {
      setError(
        'No se pudo guardar el material. Revisa los datos y tu conexión, luego intenta de nuevo.',
      )
      irAlPaso(mensajesRef)
    }
  }
  const enviar = (datos: DatosFormulario) => setDatosPorConfirmar(datos)
  const seleccionarSimilar = (material: MaterialSimilar) => {
    setPendiente({ materialId: material.id, titulo: material.titulo })
    irAlPaso(copiasRef)
  }
  const agregarAlExistente = async () => {
    if (!pendiente || !(await formulario.trigger(['cantidad', 'ubicacionesIds']))) return
    setError(null)
    await crearCopias(
      pendiente.materialId,
      exigirUbicaciones(
        formulario.getValues('cantidad'),
        formulario.getValues('ubicacionesIds'),
      ),
      pendiente.titulo,
    )
  }

  const reiniciar = () => {
    formulario.reset(fichaVacia)
    busquedaIsbn.reset()
    setResumen(null)
    setPendiente(null)
    setError(null)
    irAlPaso(registroRef)
  }
  if (resumen)
    return (
      <section ref={resultadoRef} tabIndex={-1} className="destino-flujo">
        <ResumenExito resumen={resumen} onOtro={reiniciar} />
      </section>
    )
  return (
    <div className="space-y-6">
      {cargandoCatalogos && (
        <IndicadorCarga
          mensaje="Cargando listas y catálogos…"
          subtexto="Preparando opciones de tipos de libro, categorías y estantes."
        />
      )}
      {errorCatalogos && (
        <Alert>
          No se pudieron cargar las opciones. Recarga la página e intenta de nuevo.
        </Alert>
      )}
      {error && (
        <section ref={mensajesRef} tabIndex={-1} className="destino-flujo">
          <Alert>{error}</Alert>
        </section>
      )}
      {!pendiente && (
        <BuscarPorIsbn
          estado={{ buscando: busquedaIsbn.isPending, mensaje: mensajeIsbn() }}
          onBuscar={(isbn) => void buscarIsbn(isbn)}
        />
      )}
      {tituloConDemora.trim().length >= 3 && (
        <Similares
          materiales={similares.data ?? []}
          cargando={similares.isLoading}
          error={similares.isError}
          onAgregarCopias={seleccionarSimilar}
        />
      )}
      {pendiente && (
        <Tarjeta
          destacada
          ref={copiasRef}
          tabIndex={-1}
          className="destino-flujo"
          aria-live="polite"
        >
          <h2 className="text-2xl font-bold">Agregar copias a {pendiente.titulo}</h2>
          <p>
            La ficha ya existe. Indica cuántas copias llegaron y dónde guardarás cada una;
            después confirma.
          </p>
          <CamposCopiasMaterial
            formulario={formulario}
            ubicaciones={ubicaciones.data ?? []}
            cargando={cargandoCatalogos}
            onNuevaUbicacion={() => setDialogo('ubicacion')}
          />
          <div className="flex flex-wrap gap-3">
            <Button
              icono={Check}
              onClick={() => void agregarAlExistente()}
              disabled={agregarCopias.isPending}
            >
              {agregarCopias.isPending ? 'Guardando…' : 'Sí, agregar copias'}
            </Button>
            <Button
              variante="secundario"
              onClick={() => {
                setPendiente(null)
                busquedaIsbn.reset()
                irAlPaso(registroRef)
              }}
            >
              Volver al registro
            </Button>
          </div>
        </Tarjeta>
      )}
      {!pendiente && (
        <section ref={registroRef} tabIndex={-1} className="destino-flujo">
          <FormularioMaterial
            formulario={formulario}
            tipos={tipos.data ?? []}
            categorias={categorias.data ?? []}
            ubicaciones={ubicaciones.data ?? []}
            editoriales={editoriales.data ?? []}
            cargandoCatalogos={cargandoCatalogos}
            onNuevo={setDialogo}
            onEnviar={enviar}
            guardando={registrar.isPending || agregarCopias.isPending}
          />
        </section>
      )}
      {dialogo && (
        <NuevoCatalogoDialog
          abierto
          tipo={dialogo}
          onCerrar={() => setDialogo(null)}
          onCreado={(id) => {
            if (dialogo === 'tipos_material') formulario.setValue('tipoMaterialId', id)
            if (dialogo === 'categorias') formulario.setValue('categoriaId', id)
            if (dialogo === 'ubicacion')
              formulario.setValue(
                'ubicacionesIds',
                completarUbicaciones(formulario.getValues('cantidad'), []).map(() => id),
                { shouldValidate: true },
              )
          }}
        />
      )}
      <Dialog
        abierto={Boolean(datosPorConfirmar)}
        titulo="Confirmar registro"
        onCerrar={() => setDatosPorConfirmar(null)}
      >
        {datosPorConfirmar && (
          <div className="space-y-5">
            <p>
              Vas a guardar <strong>{datosPorConfirmar.titulo}</strong> y{' '}
              <strong>
                {datosPorConfirmar.cantidad}{' '}
                {datosPorConfirmar.cantidad === 1 ? 'copia' : 'copias'}
              </strong>
              . Revisa los datos antes de continuar.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                icono={Check}
                onClick={() => {
                  void guardar(datosPorConfirmar)
                  setDatosPorConfirmar(null)
                }}
              >
                Sí, guardar
              </Button>
              <Button variante="secundario" onClick={() => setDatosPorConfirmar(null)}>
                Seguir revisando
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
