import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Paginacion } from '@/components/ui/Paginacion'
import { TextField } from '@/components/ui/TextField'
import { useTiposPersona } from '@/features/personas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { usePaginas } from '@/lib/usePaginas'
import { descargarExcel } from '../descargarExcel'
import { crearPlantillaPersonas, leerArchivoPersonas } from '../leerPersonas'
import type { ArchivoPersonas, ResultadoPersonas } from '../types'
import { useDnisRegistrados, useImportarPersonas } from '../useIntercambioDatos'
import { TablaPersonasExcel } from './TablaPersonasExcel'

export function ImportarPersonas() {
  const revisionRef = useRef<HTMLElement>(null)
  const tipos = useTiposPersona()
  const registrados = useDnisRegistrados()
  const importar = useImportarPersonas()
  const [tipoPorDefecto, setTipoPorDefecto] = useState('Alumno')
  const [leyendo, setLeyendo] = useState(false)
  const [archivo, setArchivo] = useState<ArchivoPersonas | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  const [resultado, setResultado] = useState<ResultadoPersonas | null>(null)
  const [error, setError] = useState<string | null>(null)

  const nuevas = useMemo(
    () => (archivo?.personas ?? []).filter(({ dni }) => !registrados.data?.has(dni)),
    [archivo, registrados.data],
  )
  const yaRegistradas = (archivo?.personas.length ?? 0) - nuevas.length
  const problemas = archivo?.problemas ?? []
  const paginasProblemas = usePaginas(problemas)

  const cargar = async (file: File) => {
    setLeyendo(true)
    setError(null)
    setArchivo(null)
    setResultado(null)
    try {
      setArchivo(
        await leerArchivoPersonas(await file.arrayBuffer(), file.name, tipoPorDefecto),
      )
      irAlPaso(revisionRef)
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : 'No se pudo leer el archivo.')
    } finally {
      setLeyendo(false)
    }
  }

  const guardar = async () => {
    setError(null)
    try {
      setResultado(await importar.mutateAsync(nuevas))
      setArchivo(null)
      irAlPaso(revisionRef)
    } catch {
      setError(
        'No se pudo registrar la lista y no se guardó a nadie. Revisa tu conexión e intenta de nuevo.',
      )
    } finally {
      setConfirmar(false)
    }
  }

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Registrar personas desde Excel</h2>
      <p>
        El Excel necesita las columnas <strong>DNI</strong>,{' '}
        <strong>Apellido paterno</strong> y <strong>Nombres</strong>. También puede tener
        Apellido materno, Tipo y Correo. No se guarda nadie hasta que confirmes.
      </p>
      <Button
        variante="secundario"
        onClick={() =>
          void crearPlantillaPersonas()
            .then((buffer) => descargarExcel(buffer, 'plantilla-personas.xlsx'))
            .catch(() => setError('No se pudo preparar la plantilla. Intenta de nuevo.'))
        }
      >
        Descargar plantilla vacía
      </Button>
      <div className="space-y-1">
        <TextField
          label="Tipo para las filas que no lo indican"
          list="tipos-persona-excel"
          value={tipoPorDefecto}
          disabled={Boolean(archivo)}
          onChange={(evento) => setTipoPorDefecto(evento.target.value)}
        />
        <datalist id="tipos-persona-excel">
          {(tipos.data ?? []).map((tipo) => (
            <option key={tipo.id} value={tipo.nombre} />
          ))}
        </datalist>
        <p className="text-tinta-suave text-base">
          Escríbelo antes de elegir el archivo. Si el tipo no existe, se crea.
        </p>
      </div>
      <label className="border-borde block space-y-2 rounded-xl border-2 bg-white p-4 font-bold">
        Lista de personas (.xlsx, hasta 5.000 filas)
        <input
          className="block min-h-12 w-full"
          type="file"
          accept=".xlsx"
          disabled={leyendo || importar.isPending || !registrados.isSuccess}
          onChange={(evento) => {
            const file = evento.target.files?.[0]
            if (file) void cargar(file)
            evento.target.value = ''
          }}
        />
      </label>
      {leyendo && <p role="status">Leyendo el archivo…</p>}
      {registrados.isError && (
        <Alert>
          No se pudo consultar a las personas ya registradas.{' '}
          <Button variante="secundario" onClick={() => void registrados.refetch()}>
            Reintentar conexión
          </Button>
        </Alert>
      )}
      {error && <Alert>{error}</Alert>}

      <section
        ref={revisionRef}
        tabIndex={-1}
        className="destino-flujo space-y-5"
        aria-label="Revisión de la lista"
      >
        {resultado && (
          <>
            <Alert variante="exito">
              Se {resultado.creadas === 1 ? 'registró' : 'registraron'}{' '}
              {resultado.creadas} {resultado.creadas === 1 ? 'persona' : 'personas'}.
              {resultado.omitidas > 0 &&
                ` Se ${resultado.omitidas === 1 ? 'omitió' : 'omitieron'} ${resultado.omitidas} que ya ${resultado.omitidas === 1 ? 'estaba registrada' : 'estaban registradas'}.`}
            </Alert>
            <Link
              to="/credenciales"
              className="text-primario inline-flex min-h-12 items-center font-bold underline"
            >
              Imprimir credenciales
            </Link>
          </>
        )}
        {archivo && (
          <>
            <h3 className="text-2xl font-bold">Revisa antes de guardar</h3>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                <strong>{nuevas.length}</strong> por registrar
              </li>
              <li>
                <strong>{yaRegistradas}</strong> con un DNI ya registrado: no se cambian
              </li>
              <li>
                <strong>{problemas.length}</strong> con algo por corregir: no se registran
              </li>
            </ul>
            {problemas.length > 0 && (
              <section className="space-y-3">
                <h4 className="text-xl font-bold">Filas por corregir</h4>
                <p className="text-tinta-suave">
                  Corrígelas en tu Excel y vuelve a cargarlo. Puedes registrar ahora a las
                  demás: no se duplicarán.
                </p>
                <ul className="border-borde divide-borde divide-y-2 rounded-2xl border-2 bg-white">
                  {paginasProblemas.visibles.map(({ lugar, quien, motivo }) => (
                    <li key={lugar} className="p-4">
                      <strong>{lugar}</strong>
                      {quien && ` · ${quien}`}
                      <span className="text-peligro block font-bold">{motivo}</span>
                    </li>
                  ))}
                </ul>
                <Paginacion
                  pagina={paginasProblemas.pagina}
                  paginas={paginasProblemas.paginas}
                  onCambiar={paginasProblemas.setPagina}
                  etiqueta="Páginas de filas por corregir"
                />
              </section>
            )}
            {nuevas.length > 0 && <TablaPersonasExcel personas={nuevas} />}
            <div className="flex flex-wrap gap-3">
              <Button disabled={!nuevas.length} onClick={() => setConfirmar(true)}>
                Registrar {nuevas.length} {nuevas.length === 1 ? 'persona' : 'personas'}
              </Button>
              <Button variante="secundario" onClick={() => setArchivo(null)}>
                Elegir otro archivo
              </Button>
            </div>
          </>
        )}
      </section>

      <Dialog
        abierto={confirmar}
        titulo="Confirmar registro"
        onCerrar={() => setConfirmar(false)}
      >
        <div className="space-y-5">
          <p>
            Vas a registrar a <strong>{nuevas.length}</strong>{' '}
            {nuevas.length === 1 ? 'persona' : 'personas'} desde{' '}
            <strong className="break-all">{archivo?.nombre}</strong>. Cada una recibirá su
            código de credencial.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button disabled={importar.isPending} onClick={() => void guardar()}>
              {importar.isPending ? 'Guardando…' : 'Sí, registrar'}
            </Button>
            <Button variante="secundario" onClick={() => setConfirmar(false)}>
              Seguir revisando
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
