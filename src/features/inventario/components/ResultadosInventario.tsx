import { BookDown, Check, MapPin, Printer, SearchX } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Button } from '@/components/ui/Button'
import { Casilla } from '@/components/ui/Casilla'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { TarjetaCifra } from '@/components/ui/TarjetaCifra'
import type { Ubicacion } from '@/features/catalogos'
import type { DatosActualizarEjemplar, EjemplarDetallado } from '@/features/ejemplares'
import { useActualizarEstadoEjemplar } from '@/features/ejemplares/useEjemplares'
import { compararInventario } from '../compararInventario'
import { nombreUbicacion } from '../nombreUbicacion'
import type { Inventario } from '../types'

interface ResultadosInventarioProps {
  inventario: Inventario
  copias: EjemplarDetallado[]
  ubicaciones: Ubicacion[]
  /** El estante que se está escaneando ahora. */
  ubicacionId?: number
}

export function ResultadosInventario({
  inventario,
  copias,
  ubicaciones,
  ubicacionId,
}: ResultadosInventarioProps) {
  const [verTodo, setVerTodo] = useState(false)
  const actualizar = useActualizarEstadoEjemplar()
  const soloEste = verTodo ? undefined : ubicacionId
  const { lecturas } = inventario
  const { esperadas, enSuSitio, faltan, enOtroSitio, estadoEquivocado, prestadas } =
    compararInventario(copias, lecturas, soloEste)

  const lugares = new Map(ubicaciones.map((lugar) => [lugar.id, nombreUbicacion(lugar)]))
  const revisadas = new Set(lecturas.map((lectura) => lectura.ubicacionId))
  // Solo los estantes que tienen libros por revisar.
  const conLibros = new Set(copias.map((copia) => copia.ubicacionId))
  const sinRevisar = ubicaciones.filter(
    ({ id }) => conLibros.has(id) && !revisadas.has(id),
  )

  const corregir = (copia: EjemplarDetallado, datos: Partial<DatosActualizarEjemplar>) =>
    actualizar.mutate({
      ejemplarId: copia.id,
      datos: {
        estado: copia.estado,
        ubicacionId: copia.ubicacionId,
        observaciones: copia.observaciones ?? '',
        ...datos,
      },
    })

  const corregida = copias.find(({ id }) => id === actualizar.variables?.ejemplarId)

  if (!soloEste && !lecturas.length)
    return (
      <SinResultados titulo="Todavía no se escaneó ningún libro">
        Aquí aparecerá lo que falta y lo que está fuera de su sitio.
      </SinResultados>
    )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 print:hidden">
        {ubicacionId && (
          <Casilla
            checked={verTodo}
            onChange={(evento) => setVerTodo(evento.target.checked)}
          >
            Ver todos los estantes ya revisados
          </Casilla>
        )}
        <Button icono={Printer} variante="secundario" onClick={() => window.print()}>
          Imprimir resultado
        </Button>
      </div>
      <p className="text-xl font-bold">
        {soloEste
          ? lugares.get(soloEste)
          : `${revisadas.size} ${revisadas.size === 1 ? 'estante y nivel revisado' : 'estantes y niveles revisados'}`}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaCifra
          titulo={`En su sitio (de ${esperadas})`}
          valor={enSuSitio.length}
          tono="exito"
        />
        <TarjetaCifra
          titulo="Faltan"
          valor={faltan.length}
          tono={faltan.length ? 'peligro' : 'neutro'}
        />
        <TarjetaCifra
          titulo="En otro sitio"
          valor={enOtroSitio.length}
          tono={enOtroSitio.length ? 'aviso' : 'neutro'}
        />
        <TarjetaCifra titulo="Prestados" valor={prestadas.length} tono="info" />
      </div>
      {actualizar.isSuccess && (
        <Alert variante="exito">
          {actualizar.variables.datos.estado === 'perdido'
            ? `${corregida?.codigo} quedó como perdido. Si aparece, escanéalo aquí o cambia su estado en Mantenimiento de copias.`
            : `Se guardó la corrección de ${corregida?.codigo}.`}
        </Alert>
      )}
      {actualizar.isError && (
        <Alert>
          No se pudo corregir la copia. Revisa tu conexión e intenta de nuevo.
        </Alert>
      )}
      {soloEste && !revisadas.has(soloEste) && (
        <p className="text-tinta-suave">
          Escanea el primer libro de este estante. Los que no escanees quedarán en
          “Faltan”.
        </p>
      )}
      <ListaCopias
        titulo="Faltan"
        explicacion="Deberían estar en estos estantes y no se escanearon. Búscalos antes de darlos por perdidos."
        copias={faltan.map((copia) => ({ copia, detalle: copia.ubicacion }))}
        accion={(copia) => (
          <Button
            icono={SearchX}
            variante="secundario"
            disabled={actualizar.isPending}
            onClick={() => corregir(copia, { estado: 'perdido' })}
          >
            Marcar como perdido
          </Button>
        )}
      />
      <ListaCopias
        titulo="En otro sitio"
        explicacion="Llévalos a su estante, o deja registrado el sitio donde los encontraste."
        copias={enOtroSitio.map(({ copia, ubicacionId: vista }) => ({
          copia,
          detalle: `Está en ${lugares.get(vista)}. Registrado en ${copia.ubicacion ?? 'ningún estante'}.`,
          vista,
        }))}
        accion={(copia, vista) => (
          <Button
            icono={MapPin}
            variante="secundario"
            disabled={actualizar.isPending}
            onClick={() => corregir(copia, { ubicacionId: vista ?? null })}
          >
            Registrar en {lugares.get(vista ?? 0)}
          </Button>
        )}
      />
      <ListaCopias
        titulo="Figuran prestados o perdidos, pero están en el estante"
        explicacion="Registra la devolución o vuelve a marcarlos como disponibles."
        copias={estadoEquivocado.map((copia) => ({
          copia,
          detalle: copia.prestamoActivo
            ? `Prestado a ${copia.prestamoActivo.persona}`
            : copia.estado === 'baja'
              ? 'Dado de baja'
              : 'Perdido',
        }))}
        accion={(copia) =>
          copia.prestamoActivo ? (
            <BotonEnlace
              icono={BookDown}
              to={`/prestamos?tab=devolver&prestamoId=${copia.prestamoActivo.prestamoId}`}
            >
              Registrar devolución
            </BotonEnlace>
          ) : (
            <Button
              icono={Check}
              variante="secundario"
              disabled={actualizar.isPending}
              onClick={() => corregir(copia, { estado: 'disponible' })}
            >
              Marcar como disponible
            </Button>
          )
        }
      />
      <ListaCopias
        titulo="Prestados"
        explicacion="No están en el estante porque los tiene alguien. No hay que hacer nada."
        copias={prestadas.map((copia) => ({
          copia,
          detalle: copia.prestamoActivo?.persona ?? null,
        }))}
      />
      {!soloEste && sinRevisar.length > 0 && (
        <p>
          <strong>Con libros y sin revisar:</strong>{' '}
          {sinRevisar.map(nombreUbicacion).join(' · ')}.
        </p>
      )}
    </div>
  )
}

interface ListaCopiasProps {
  titulo: string
  explicacion: string
  copias: { copia: EjemplarDetallado; detalle: string | null; vista?: number }[]
  accion?: (copia: EjemplarDetallado, vista?: number) => ReactNode
}

function ListaCopias({ titulo, explicacion, copias, accion }: ListaCopiasProps) {
  if (!copias.length) return null
  return (
    <section className="space-y-3" aria-label={titulo}>
      <h3 className="text-xl font-bold">
        {titulo} ({copias.length})
      </h3>
      <p className="text-tinta-suave">{explicacion}</p>
      <Tabla
        columnas={[
          'Código',
          'Título',
          'Detalle',
          ...(accion ? [<span className="print:hidden">Acción</span>] : []),
        ]}
        anchoMinimo="min-w-180"
      >
        <tbody>
          {copias.map(({ copia, detalle, vista }) => (
            <tr key={copia.id}>
              <td className="font-bold">{copia.codigo}</td>
              <td>{copia.titulo}</td>
              <td>{detalle ?? '—'}</td>
              {accion && <td className="print:hidden">{accion(copia, vista)}</td>}
            </tr>
          ))}
        </tbody>
      </Tabla>
    </section>
  )
}
