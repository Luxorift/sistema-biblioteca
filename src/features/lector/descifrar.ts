import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import motor from 'zxing-wasm/reader/zxing_reader.wasm?url'

// El motor se sirve desde la propia página, sin depender de otro servidor.
prepareZXingModule({
  overrides: {
    locateFile: (archivo: string, carpeta: string) =>
      archivo.endsWith('.wasm') ? motor : carpeta + archivo,
  },
})

// Lee el cuadro actual del video. EAN-13 es el código de la editorial: sirve para
// registrar un libro y, en las demás pantallas, para explicar qué hay que escanear.
export async function descifrarVideo(
  video: HTMLVideoElement,
  lienzo: HTMLCanvasElement,
): Promise<string[]> {
  if (!video.videoWidth) return []
  lienzo.width = video.videoWidth
  lienzo.height = video.videoHeight
  const dibujo = lienzo.getContext('2d', { willReadFrequently: true })
  if (!dibujo) return []
  dibujo.drawImage(video, 0, 0)
  const lecturas = await readBarcodes(
    dibujo.getImageData(0, 0, lienzo.width, lienzo.height),
    { formats: ['Code128', 'QRCode', 'EAN13'], tryHarder: true, maxNumberOfSymbols: 4 },
  )
  return lecturas.map((lectura) => lectura.text)
}
