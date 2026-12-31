import { ScanLine } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { clasesTono, type Tono } from '@/components/ui/estilos'
import type { Ubicacion } from '@/features/catalogos'
import type { EjemplarDetallado } from '@/features/ejemplares'
import {
  CamaraDiferida,
  EntradaCodigo,
  useAtenderEscaneo,
  useLector,
} from '@/features/lector'
import { nombreUbicacion } from '../nombreUbicacion'
import type { Inventario } from '../types'
import { useRegistrarLectura } from '../useInventario'

interface EscanearEstanteProps {
  inventario: Inventario
  copias: EjemplarDetallado[]
  ubicaciones: Ubicacion[]
  ubicacionId?: number
  onUbicacion: (id: number | undefined) => void
  /** Para una copia que se registró después de abrir esta pantalla. */
  onBuscarDeNuevo: () => Promise<EjemplarDetallado[]>
}

interface Aviso {
  numero: number
  tono: Tono
  texto: string
}

const AVISOS_VISIBLES = 5

export function EscanearEstante({
  inventario,
  copias,
  ubicaciones,
  ubicacionId,
  onUbicacion,
  onBuscarDeNuevo,
}: EscanearEstanteProps) {
  const { recibir } = useLector()
  const registrar = useRegistrarLectura(inventario.id)
  const [camara, setCamara] = useState(false)
  const [avisos, setAvisos] = useState<Aviso[]>([])

  const avisar = (tono: Tono, texto: string) =>
    setAvisos((anteriores) => [
      { numero: (anteriores[0]?.numero ?? 0) + 1, tono, texto },
      ...anteriores.slice(0, AVISOS_VISIBLES - 1),
    ])

  const revisar = (copia: EjemplarDetallado, estante: number) => {
    const nombre = `${copia.codigo} · ${copia.titulo}`
    if (copia.prestamoActivo)
      return avisar(
        'aviso',
        `${nombre}: figura prestado a ${copia.prestamoActivo.persona}. Registra su devolución.`,
      )
    if (copia.estado === 'perdido' || copia.estado === 'baja')
      return avisar('aviso', `${nombre}: figuraba perdido o de baja y apareció.`)
    if (copia.ubicacionId !== estante)
      return avisar(
        'aviso',
        copia.ubicacion
          ? `${nombre}: su sitio es ${copia.ubicacion}.`
          : `${nombre}: no tenía un estante asignado.`,
      )
    avisar('exito', `${nombre}: está en su sitio.`)
  }

  const guardar = async (codigo: string, estante: number) => {
    const conCodigo = (lista: EjemplarDetallado[]) =>
      lista.find((copia) => copia.codigo === codigo)
    const copia = conCodigo(copias) ?? conCodigo(await onBuscarDeNuevo())
    if (!copia)
      return avisar('peligro', `${codigo}: no existe ningún libro con ese código.`)
    try {
      await registrar.mutateAsync({ ejemplarId: copia.id, ubicacionId: estante })
      revisar(copia, estante)
    } catch {
      avisar(
        'peligro',
        `${codigo}: no se guardó. Revisa tu conexión y vuelve a escanearlo.`,
      )
    }
  }

  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo === 'persona')
      avisar('peligro', `${codigo} es una credencial. Aquí se escanean libros.`)
    else if (!ubicacionId)
      avisar('peligro', 'Elige primero el estante y el nivel que vas a revisar.')
    else void guardar(codigo, ubicacionId)
    return true
  })

  return (
    <Tarjeta destacada className="print:hidden">
      <h2 className="text-2xl font-bold">1. Elige el estante y escanea sus libros</h2>
      <Select
        label="Estante y nivel que vas a revisar"
        value={ubicacionId ?? ''}
        onChange={(evento) => {
          onUbicacion(Number(evento.target.value) || undefined)
          setAvisos([])
          if (!evento.target.value) setCamara(false)
        }}
      >
        <option value="">Elige una opción</option>
        {ubicaciones.map((ubicacion) => (
          <option key={ubicacion.id} value={ubicacion.id}>
            {nombreUbicacion(ubicacion)}
          </option>
        ))}
      </Select>
      {ubicacionId && (
        <>
          <p>
            Pasa los libros uno por uno. Con la cámara no hace falta tocar nada entre un
            libro y otro: suena un pitido con cada uno.
          </p>
          <Button
            variante={camara ? 'secundario' : 'primario'}
            onClick={() => setCamara(!camara)}
          >
            <ScanLine aria-hidden size={22} />
            {camara ? 'Cerrar la cámara' : 'Escanear con la cámara'}
          </Button>
          {camara && <CamaraDiferida continuo onCodigo={recibir} />}
          <EntradaCodigo />
          <ol
            className="space-y-2"
            aria-label="Últimos libros escaneados"
            aria-live="polite"
          >
            {avisos.map(({ numero, tono, texto }) => (
              <li key={numero} className={`rounded-xl border-2 p-3 ${clasesTono[tono]}`}>
                {texto}
              </li>
            ))}
          </ol>
        </>
      )}
    </Tarjeta>
  )
}
