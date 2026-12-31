// @vitest-environment node
import { expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import {
  crearPlantillaPersonas,
  leerArchivoPersonas,
} from '@/features/intercambio-datos/leerPersonas'
import { leerSalon, nombreSalon, type Nivel } from '@/lib/salon'

async function leer(filas: unknown[][], tipo = 'Alumno', nivel?: Nivel) {
  const libro = new ExcelJS.Workbook()
  libro.addWorksheet('Primero A').addRows(filas)
  return leerArchivoPersonas(
    (await libro.xlsx.writeBuffer()) as unknown as ArrayBuffer,
    'lista.xlsx',
    tipo,
    nivel,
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
      grado: '',
      seccion: '',
      celular: '',
      correo: '',
    },
    {
      dni: '09876543',
      apellidoPaterno: 'Quispe',
      apellidoMaterno: '',
      nombres: 'José',
      tipo: 'Docente',
      grado: '',
      seccion: '',
      celular: '',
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

it('entiende las formas habituales de escribir el salón', () => {
  const salon = (texto: string, nivel?: Nivel) => {
    const leido = leerSalon(texto, nivel)
    return leido && nombreSalon(leido.grado, leido.seccion)
  }
  expect(salon('3° B secundaria')).toBe('3.° B de secundaria')
  expect(salon('Tercero "B" de Secundaria')).toBe('3.° B de secundaria')
  expect(salon('3ro sec.')).toBe('3.° de secundaria')
  expect(salon('3.°B', 'primaria')).toBe('3.° B de primaria')
  expect(salon('Primer grado de primaria')).toBe('1.° de primaria')
  expect(salon('6')).toBe('6.° de primaria')
  // Sin el nivel no se adivina, y secundaria solo llega a quinto.
  for (const confuso of ['3', '6 secundaria', '7 primaria', 'B', '3 A B secundaria'])
    expect(salon(confuso)).toBeNull()
})

it('lee grado, sección y celular, y pide corregir lo que no se entiende', async () => {
  const cabecera = ['DNI', 'Apellido paterno', 'Nombres', 'Grado', 'Sección', 'Teléfono']
  const { personas, problemas } = await leer(
    [
      cabecera,
      ['00000001', 'Soto', 'Luis', 3, 'b', '+51 987 654 321'],
      ['00000002', 'Soto', 'Eva', '5 primaria', '', 987654321],
      ['00000003', 'Soto', 'Leo', 'sin grado', '', ''],
      ['00000004', 'Soto', 'Ana', '', '', '12345'],
    ],
    'Alumno',
    'secundaria',
  )
  expect(
    personas.map(({ grado, seccion, celular }) => [grado, seccion, celular]),
  ).toEqual([
    ['3.° de secundaria', 'B', '987654321'],
    ['5.° de primaria', '', '987654321'],
  ])
  expect(problemas.map(({ motivo }) => motivo)).toEqual([
    expect.stringMatching(/No se entiende el grado/),
    expect.stringMatching(/celular debe tener 9/),
  ])
})

it('el nivel puede venir en su propia columna', async () => {
  const { personas } = await leer([
    ['DNI', 'Apellido paterno', 'Nombres', 'Grado y sección', 'Nivel'],
    ['00000001', 'Soto', 'Luis', '3° C', 'Secundaria'],
  ])
  expect(personas[0]).toMatchObject({ grado: '3.° de secundaria', seccion: 'C' })
})

it('avisa cuando el grado no dice si es de primaria o de secundaria', async () => {
  const filas = [
    ['DNI', 'Apellido paterno', 'Nombres', 'Grado'],
    ['71234567', 'Quispe', 'Ana', '3'],
  ]
  const sinNivel = await leer(filas)
  expect(sinNivel.faltaNivel).toBe(true)
  expect(sinNivel.problemas[0].motivo).toContain('primaria o de secundaria')
  const conNivel = await leer(filas, 'Alumno', 'secundaria')
  expect(conNivel.faltaNivel).toBe(false)
  expect(conNivel.personas).toHaveLength(1)
  // Un grado que no se entiende no se arregla eligiendo el nivel.
  expect((await leer([filas[0], ['71234567', 'Quispe', 'Ana', 'zzz']])).faltaNivel).toBe(
    false,
  )
})
