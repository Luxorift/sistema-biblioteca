import QRCode from 'qrcode'
import { useMemo } from 'react'

interface CodigoQRProps {
  codigo: string
  tamano?: number
}

const MARGEN = 1

// Un trazo por cada cuadro oscuro. Se dibuja al instante, así nunca sale en blanco al
// imprimir, y en el papel queda nítido a cualquier tamaño.
function dibujar(codigo: string) {
  const { modules } = QRCode.create(codigo, { errorCorrectionLevel: 'M' })
  let trazo = ''
  for (let fila = 0; fila < modules.size; fila++)
    for (let columna = 0; columna < modules.size; columna++)
      if (modules.get(fila, columna))
        trazo += `M${columna + MARGEN} ${fila + MARGEN}h1v1h-1z`
  return { trazo, lado: modules.size + MARGEN * 2 }
}

export function CodigoQR({ codigo, tamano = 80 }: CodigoQRProps) {
  const { trazo, lado } = useMemo(() => dibujar(codigo), [codigo])
  return (
    <svg
      role="img"
      aria-label={`Código QR para ${codigo}`}
      viewBox={`0 0 ${lado} ${lado}`}
      width={tamano}
      height={tamano}
      shapeRendering="crispEdges"
      className="shrink-0 bg-white"
    >
      <path d={trazo} fill="#000000" />
    </svg>
  )
}
