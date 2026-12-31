import { Eraser } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { useConsultarCopia } from '@/features/ejemplares/useEjemplares'
import {
  BotonEscanear,
  EntradaCodigo,
  ResultadoEscaneo,
  useAtenderEscaneo,
  type CodigoBiblioteca,
} from '@/features/lector'
import { useConsultarCredencial } from '@/features/personas/usePersonas'

interface Lectura {
  numero: number
  codigo: CodigoBiblioteca
}

// Un libro y una persona seguidos forman pareja; cualquier otra lectura empieza de nuevo.
function agregarLectura(lecturas: Lectura[], codigo: CodigoBiblioteca): Lectura[] {
  const nueva = { numero: (lecturas[0]?.numero ?? 0) + 1, codigo }
  const formaPareja = lecturas.length === 1 && lecturas[0].codigo.tipo !== codigo.tipo
  return formaPareja ? [nueva, lecturas[0]] : [nueva]
}

export function AtencionMostrador() {
  const [lecturas, setLecturas] = useState<Lectura[]>([])
  useAtenderEscaneo((codigo, yaAtendido) => {
    // Si el préstamo o la devolución en curso ya usó el código, aquí no hace falta.
    setLecturas((anteriores) => (yaAtendido ? [] : agregarLectura(anteriores, codigo)))
    return true
  }, true)

  const codigoDe = (tipo: CodigoBiblioteca['tipo']) =>
    lecturas.find(({ codigo }) => codigo.tipo === tipo)?.codigo.codigo ?? ''
  const persona = useConsultarCredencial(codigoDe('persona')).data?.persona
  const copia = useConsultarCopia(codigoDe('libro')).data

  return (
    <Tarjeta aria-label="Atención por código">
      <h2 className="text-2xl font-bold">Escanear libro o credencial</h2>
      <p className="text-tinta-suave">
        Usa la cámara o un lector de barras, o escribe el código. El sistema reconoce si
        es un libro o una persona.
      </p>
      <EntradaCodigo>
        <BotonEscanear texto="Usar la cámara" />
        {lecturas.length > 0 && (
          <Button icono={Eraser} variante="secundario" onClick={() => setLecturas([])}>
            Limpiar consulta
          </Button>
        )}
      </EntradaCodigo>
      {lecturas.map(({ numero, codigo }) => (
        <div key={numero} className="border-borde border-t pt-4">
          <ResultadoEscaneo
            codigo={codigo}
            persona={persona?.activo ? persona : undefined}
            copia={copia?.estado === 'disponible' ? copia : undefined}
          />
        </div>
      ))}
    </Tarjeta>
  )
}
