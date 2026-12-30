// @vitest-environment node
import { expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import {
  crearPlantillaPersonas,
  leerArchivoPersonas,
} from '@/features/intercambio-datos/leerPersonas'

async function leer(filas: unknown[][], tipo = 'Alumno') {
  const libro = new ExcelJS.Workbook()
  libro.addWorksheet('Primero A').addRows(filas)
  return leerArchivoPersonas(
    (await libro.xlsx.writeBuffer()) as unknown as ArrayBuffer,
    'lista.xlsx',
    tipo,
  )
}

it('reconoce cabeceras desplazadas, repone ceros del DNI y completa el tipo', async () => {
  const { personas, problemas } = await leer([
    ['Colegio'],
    [],
    ['N°', 'N° DNI', 'Ap. Paterno', 'Ap. Materno', 'NOMBRES', 'Tipo', 'E-mail'],
    [1, 1234567, 'De la Cruz', 'Ñahui', 'Ana', null, null],
    [2, '09876543', 'Quispe', null, 'José', 'Docente', 'jose@example.test'],
    [3, null, null, null, null, null, null],
  ])
  expect(problemas).toEqual([])
  expect(personas).toEqual([
    {
      dni: '01234567',
      apellidoPaterno: 'De la Cruz',
      apellidoMaterno: 'Ñahui',
      nombres: 'Ana',
      tipo: 'Alumno',
      correo: '',
    },
    {
      dni: '09876543',
      apellidoPaterno: 'Quispe',
      apellidoMaterno: '',
      nombres: 'José',
      tipo: 'Docente',
      correo: 'jose@example.test',
    },
  ])
})

it('separa las filas con errores y las repetidas indicando dónde están', async () => {
  const { personas, problemas } = await leer(
    [
      ['DNI', 'Apellido paterno', 'Nombres', 'Correo'],
      ['12345678', 'Pérez', 'Ana', ''],
      ['12345678', 'Pérez', 'Ana', ''],
      [123, 'Soto', 'Luis', ''],
      ['11112222', '', 'Eva', 'sin-arroba'],
    ],
    'Alumno',
  )
  expect(personas).toHaveLength(1)
  expect(problemas.map(({ lugar }) => lugar)).toEqual([
    'Primero A, fila 3',
    'Primero A, fila 4',
    'Primero A, fila 5',
  ])
  expect(problemas[0].motivo).toMatch(/Primero A, fila 2/)
  expect(problemas[1].motivo).toMatch(/8 números/)
  expect(problemas[2].motivo).toMatch(/apellido paterno.*correo/i)
})

it('explica qué falta si el archivo no tiene las columnas necesarias', async () => {
  await expect(leer([['Título', 'Autor']])).rejects.toThrow(/plantilla/)
  await expect(
    leer(
      [
        ['DNI', 'Apellido paterno', 'Nombres'],
        ['12345678', 'Pérez', 'Ana'],
      ],
      ' ',
    ),
  ).resolves.toMatchObject({
    personas: [],
    problemas: [{ motivo: expect.stringMatching(/tipo/) }],
  })
})

it('la plantilla descargada se puede volver a cargar', async () => {
  const lectura = await leerArchivoPersonas(
    await crearPlantillaPersonas(),
    'plantilla.xlsx',
    'Alumno',
  )
  expect(lectura.personas).toEqual([])
})
