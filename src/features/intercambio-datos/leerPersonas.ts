import type ExcelJS from 'exceljs'
import { z } from 'zod'
import { esquemaPersona } from '@/features/personas'
import { leerSalon, nombreGrado, type Nivel } from '@/lib/salon'
import { normalizarTexto } from '@/lib/texto'
import { cargarExcel } from './cargarExcel'
import { abrirLibro, valorCelda } from './leerExcel'
import type { ArchivoPersonas, PersonaExcel } from './types'

type CampoPersona = keyof PersonaExcel

export const columnasPersonas: Record<CampoPersona, string> = {
  dni: 'DNI',
  apellidoPaterno: 'Apellido paterno',
  apellidoMaterno: 'Apellido materno',
  nombres: 'Nombres',
  tipo: 'Tipo',
  grado: 'Grado',
  seccion: 'Sección',
  celular: 'Celular',
  correo: 'Correo',
}

// "Nivel" solo completa el grado: hay listas que lo ponen en su propia columna.
type ColumnaExcel = CampoPersona | 'nivel'

const aliasColumnas: Record<ColumnaExcel, string[]> = {
  dni: ['dni', 'numero de dni', 'n dni', 'nro dni', 'numero de documento', 'documento'],
  apellidoPaterno: ['apellido paterno', 'ap paterno', 'ape paterno', 'paterno'],
  apellidoMaterno: ['apellido materno', 'ap materno', 'ape materno', 'materno'],
  nombres: ['nombres', 'nombre'],
  tipo: ['tipo', 'tipo de persona', 'cargo'],
  grado: ['grado', 'grado y seccion', 'salon', 'aula', 'ano y seccion'],
  nivel: ['nivel'],
  seccion: ['seccion'],
  celular: [
    'celular',
    'telefono',
    'celular del apoderado',
    'telefono del apoderado',
    'celular apoderado',
    'telefono apoderado',
    'whatsapp',
  ],
  correo: ['correo', 'correo electronico', 'email', 'e mail'],
}
const campos = Object.keys(columnasPersonas) as CampoPersona[]
const columnas = Object.keys(aliasColumnas) as ColumnaExcel[]
const obligatorios: CampoPersona[] = ['dni', 'apellidoPaterno', 'nombres']

const MAXIMO_FILAS = 5000
const FILAS_PARA_BUSCAR_CABECERA = 20

const FALTA_NIVEL = 'Falta decir si el grado es de primaria o de secundaria.'
const GRADO_DESCONOCIDO =
  'No se entiende el grado. Escríbelo como "3 secundaria" o "5 primaria".'

const soloFaltaNivel = (grado: string) =>
  !leerSalon(grado) && Boolean(leerSalon(grado, 'primaria'))

const esquemaFila = esquemaPersona.omit({ tipoPersonaId: true, grado: true }).extend({
  tipo: z
    .string()
    .trim()
    .min(1, 'Falta el tipo de persona.')
    .max(80, 'El tipo de persona es demasiado largo.'),
  grado: z.string().superRefine((valor, contexto) => {
    if (!valor || leerSalon(valor)) return
    contexto.addIssue({
      code: 'custom',
      message: soloFaltaNivel(valor) ? FALTA_NIVEL : GRADO_DESCONOCIDO,
    })
  }),
})

function nombreColumna(valor: ExcelJS.CellValue): string {
  return normalizarTexto(String(valorCelda(valor) ?? ''))
}

// Excel quita los ceros de la izquierda cuando guarda el DNI como número.
function leerDni(valor: ExcelJS.CellValue): string {
  const dni = valorCelda(valor)
  const texto = String(dni ?? '').replace(/\s/g, '')
  // Con menos cifras es más probable que falten números a que falten ceros.
  return typeof dni === 'number' && texto.length >= 6 ? texto.padStart(8, '0') : texto
}

function buscarCabecera(hoja: ExcelJS.Worksheet) {
  const ultima = Math.min(hoja.rowCount, FILAS_PARA_BUSCAR_CABECERA)
  for (let numero = 1; numero <= ultima; numero++) {
    const fila = hoja.getRow(numero)
    const posiciones: Partial<Record<ColumnaExcel, number>> = {}
    fila.eachCell((celda, columna) => {
      const nombre = nombreColumna(celda.value)
      const campo = columnas.find((clave) => aliasColumnas[clave].includes(nombre))
      if (campo) posiciones[campo] ??= columna
    })
    if (obligatorios.every((campo) => posiciones[campo])) return { numero, posiciones }
  }
  return null
}

/** Separa las filas listas para registrar de las que hay que corregir en el Excel. */
export async function leerArchivoPersonas(
  buffer: ArrayBuffer,
  nombre: string,
  tipoPorDefecto: string,
  nivelPorDefecto: Nivel | '' = '',
): Promise<ArchivoPersonas> {
  const libro = await abrirLibro(buffer, nombre)
  const personas: PersonaExcel[] = []
  const problemas: ArchivoPersonas['problemas'] = []
  const lugarPorDni = new Map<string, string>()
  let conCabecera = false
  let faltaNivel = false

  for (const hoja of libro.worksheets) {
    const cabecera = buscarCabecera(hoja)
    if (!cabecera) continue
    conCabecera = true
    hoja.eachRow((fila, numero) => {
      if (numero <= cabecera.numero) return
      const celda = (campo: ColumnaExcel) => {
        const columna = cabecera.posiciones[campo]
        return columna ? fila.getCell(columna).value : null
      }
      const texto = (campo: ColumnaExcel) => String(valorCelda(celda(campo)) ?? '').trim()
      const grado = `${texto('grado')} ${texto('nivel')}`.trim()
      const salon = texto('grado') ? leerSalon(grado, nivelPorDefecto) : null
      const datos: PersonaExcel = {
        dni: leerDni(celda('dni')),
        apellidoPaterno: texto('apellidoPaterno'),
        apellidoMaterno: texto('apellidoMaterno'),
        nombres: texto('nombres'),
        tipo: texto('tipo') || tipoPorDefecto.trim(),
        grado: salon ? nombreGrado(salon.grado) : texto('grado') && grado,
        seccion: texto('seccion') || (salon?.seccion ?? ''),
        celular: texto('celular'),
        correo: texto('correo'),
      }
      // Las filas sin datos de la persona son separadores o adornos de la hoja.
      if (!datos.dni && !datos.apellidoPaterno && !datos.nombres) return

      const lugar = `${hoja.name}, fila ${numero}`
      const quien = [datos.apellidoPaterno, datos.apellidoMaterno, datos.nombres]
        .filter(Boolean)
        .join(' ')
      const revision = esquemaFila.safeParse(datos)
      const repetida = lugarPorDni.get(datos.dni)
      if (!revision.success) {
        const motivo = revision.error.issues.map((problema) => problema.message).join(' ')
        problemas.push({ lugar, quien, motivo })
        faltaNivel ||= soloFaltaNivel(datos.grado)
      } else if (repetida) {
        problemas.push({ lugar, quien, motivo: `Su DNI ya aparece en ${repetida}.` })
      } else {
        lugarPorDni.set(datos.dni, lugar)
        personas.push(revision.data)
      }
    })
  }
  if (!conCabecera) {
    throw new Error(
      'No se encontraron las columnas DNI, Apellido paterno y Nombres. Descarga la plantilla y copia ahí tu lista.',
    )
  }
  if (personas.length + problemas.length > MAXIMO_FILAS) {
    throw new Error('Usa como máximo 5.000 personas por archivo.')
  }
  return { nombre, personas, problemas, faltaNivel }
}

export async function crearPlantillaPersonas(): Promise<ArrayBuffer> {
  const { Workbook } = await cargarExcel()
  const libro = new Workbook()
  const hoja = libro.addWorksheet('Personas', { views: [{ state: 'frozen', ySplit: 1 }] })
  hoja.columns = campos.map((campo) => ({
    key: campo,
    header: columnasPersonas[campo],
    width: 24,
  }))
  hoja.getRow(1).font = { bold: true }
  // Como texto, Excel conserva los ceros con los que empiezan algunos DNI.
  hoja.getColumn('dni').numFmt = '@'
  return (await libro.xlsx.writeBuffer()) as ArrayBuffer
}
