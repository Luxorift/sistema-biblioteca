import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Columnas } from '@/components/graficos'
import { marcasDelEje } from '@/components/graficos/escala'
import type { MaterialEncontrado } from '@/features/buscar-materiales/types'
import {
  areasPorMaterial,
  atrasosPorSalon,
  calcularSituacion,
  comoSeDevuelve,
  compararAnios,
  conOtros,
  estadoDeLasCopias,
  faltanCopias,
  lecturaPorGrado,
  masPedidos,
  porDiaDeLaSemana,
  porLector,
  porTiempoDeAtraso,
  prestamosValidos,
  quienesDebenVarios,
  resumirPrestamos,
  sinPedir,
  usoPorArea,
} from '@/features/panel/calcularPanel'
import { PanelPage } from '@/features/panel'
import { calcularPeriodo, contarEnElTiempo } from '@/features/panel/periodos'
import type { PrestamoHistorico } from '@/features/prestamos'
import { agruparMorosos } from '@/features/reportes/calcularReportes'
import type { Reserva } from '@/features/reservas/types'

const HOY = '2027-05-12'
const datos = vi.hoisted(() => ({
  prestamos: [] as unknown[],
  materiales: [] as unknown[],
  reservas: [] as unknown[],
}))
vi.mock('@/features/prestamos/useHistorial', () => ({
  usePrestamosHistoricos: () => ({ data: datos.prestamos, isError: false }),
}))
vi.mock('@/features/buscar-materiales/useBuscarMateriales', () => ({
  useBuscarMateriales: () => ({ data: datos.materiales, isError: false }),
}))
vi.mock('@/features/reservas/useReservas', () => ({
  useReservas: () => ({ data: datos.reservas, isError: false }),
}))

let siguiente = 0
const prestamo = (cambios: Partial<PrestamoHistorico> = {}) =>
  ({
    id: ++siguiente,
    materialId: 1,
    personaId: 1,
    codigo: 'BIB-000001',
    titulo: 'Paco Yunque',
    persona: 'Quispe, Ana',
    dni: '00000001',
    tipoPersona: 'Alumno',
    grado: 3,
    seccion: 'A',
    celular: null,
    fechaPrestamo: '2027-05-03',
    fechaLimite: '2027-05-10',
    fechaDevolucion: null,
    estaAtrasado: false,
    diasAtraso: 0,
    anulado: false,
    motivoAnulacion: null,
    ...cambios,
  }) as PrestamoHistorico
const atrasado = (diasAtraso: number, cambios: Partial<PrestamoHistorico> = {}) =>
  prestamo({ estaAtrasado: true, diasAtraso, ...cambios })

const material = (
  id: number,
  categoria: string | null,
  estados: string[],
): MaterialEncontrado => ({
  id,
  titulo: `Título ${id}`,
  tipoMaterialId: 1,
  tipo: 'Libro',
  categoriaId: null,
  categoria,
  editorial: null,
  anio: null,
  isbn: null,
  autores: [],
  copias: estados.map((estado, indice) => ({
    id: id * 100 + indice,
    codigo: `BIB-${id}-${indice}`,
    estado,
    ubicacion: null,
  })),
})
const reserva = (materialId: number, lista: boolean) => ({ materialId, lista }) as Reserva

describe('periodos', () => {
  it('compara cada tramo con uno igual de largo', () => {
    expect(calcularPeriodo('30-dias', HOY)).toMatchObject({
      desde: '2027-04-13',
      hasta: HOY,
      anterior: { desde: '2027-03-14', hasta: '2027-04-12' },
    })
    expect(calcularPeriodo('12-meses', HOY).desde).toBe('2026-06-01')
    expect(calcularPeriodo('este-ano', HOY).anterior).toMatchObject({
      desde: '2026-01-01',
      hasta: '2026-05-12',
    })
    expect(calcularPeriodo('todo', HOY).anterior).toBeNull()
  })

  it('el 29 de febrero se compara con el 28 del año anterior', () => {
    expect(calcularPeriodo('este-ano', '2028-02-29').anterior?.hasta).toBe('2027-02-28')
  })

  it('agrupa por día, semana, mes o año sin perder préstamos ni ocultar los vacíos', () => {
    const fechas = ['2024-03-01', '2027-02-10', '2027-04-13', '2027-05-12', '2027-05-12']
    for (const [id, cada, cuantos, suma] of [
      ['30-dias', 'día', 30, 3],
      ['3-meses', 'semana', 13, 3],
      ['12-meses', 'mes', 12, 4],
      ['todo', 'año', 4, 5],
    ] as const) {
      const resultado = contarEnElTiempo(fechas, calcularPeriodo(id, HOY))
      expect(resultado.cada).toBe(cada)
      expect(resultado.datos).toHaveLength(cuantos)
      expect(resultado.datos.reduce((total, { valor }) => total + valor, 0)).toBe(suma)
    }
  })

  it('sin préstamos previos, desde el inicio es solo hoy', () => {
    expect(contarEnElTiempo([], calcularPeriodo('todo', HOY)).datos).toHaveLength(1)
  })
})

describe('cálculos', () => {
  it('no cuenta los préstamos anulados', () => {
    expect(prestamosValidos([prestamo(), prestamo({ anulado: true })])).toHaveLength(1)
  })

  it('resume la situación de hoy', () => {
    const situacion = calcularSituacion(
      [
        atrasado(5),
        atrasado(31),
        prestamo({ fechaLimite: HOY }),
        prestamo({ fechaLimite: '2027-05-19' }),
        prestamo({ fechaLimite: '2027-05-20' }),
        prestamo({ fechaLimite: null, fechaPrestamo: '2027-04-01' }),
        prestamo({ fechaDevolucion: '2027-05-04' }),
      ],
      [reserva(1, true), reserva(1, false)],
      HOY,
    )
    expect(situacion).toEqual({
      prestados: 6,
      atrasados: 2,
      muyAtrasados: 1,
      porVencer: 2,
      olvidados: 1,
      reservasListas: 1,
    })
  })

  it('mide la puntualidad solo donde había fecha límite', () => {
    const prestamos = [
      prestamo({ fechaDevolucion: '2027-05-05' }),
      atrasado(2, { fechaDevolucion: '2027-05-12', personaId: 2 }),
      prestamo({ fechaDevolucion: '2027-05-04', fechaLimite: null }),
      atrasado(2),
    ]
    expect(resumirPrestamos(prestamos)).toEqual({
      prestamos: 4,
      personas: 2,
      porcentajeATiempo: 50,
      diasPromedio: 4,
    })
    expect(comoSeDevuelve(prestamos).map(({ valor }) => valor)).toEqual([1, 0, 1, 1])
    expect(resumirPrestamos([])).toMatchObject({
      porcentajeATiempo: null,
      diasPromedio: null,
    })
  })

  it('ordena los grados de menor a mayor y al final a los demás', () => {
    const filas = porLector([
      prestamo({ grado: null, tipoPersona: 'Docente' }),
      prestamo({ grado: 11 }),
      prestamo({ grado: 2 }),
      prestamo({ grado: 2 }),
    ])
    expect(filas.map(({ valor }) => valor)).toEqual([2, 1, 1])
    expect(filas[2].nombre).toBe('Docente')
  })

  it('el fin de semana aparece solo si hubo préstamos', () => {
    expect(porDiaDeLaSemana([prestamo()]).map(({ valor }) => valor)).toEqual([
      1, 0, 0, 0, 0,
    ])
    const conSabado = porDiaDeLaSemana([prestamo({ fechaPrestamo: '2027-05-08' })])
    expect(conSabado.at(-1)).toMatchObject({ nombre: 'Sábado', valor: 1 })
  })

  it('compara años sin inventar ceros en los meses que no han llegado', () => {
    const anios = compararAnios(
      [prestamo(), prestamo({ fechaPrestamo: '2026-12-01' })],
      HOY,
    )
    expect(anios.este.slice(3, 6)).toEqual([0, 1, null])
    expect(anios.pasado[11]).toBe(1)
    expect(anios.hayConQueComparar).toBe(true)
    expect(compararAnios([prestamo()], HOY).hayConQueComparar).toBe(false)
  })

  it('distingue fichas con el mismo título y junta el resto en Otros', () => {
    const pedidos = masPedidos([prestamo(), prestamo(), prestamo({ materialId: 2 })], 10)
    expect(pedidos.map(({ nombre, valor }) => [nombre, valor])).toEqual([
      ['Paco Yunque', 2],
      ['Paco Yunque', 1],
    ])
    const filas = [5, 3, 2, 1].map((valor) => ({ id: valor, nombre: `${valor}`, valor }))
    expect(conOtros(filas, 3).at(-1)).toMatchObject({ nombre: 'Otros (2)', valor: 3 })
    expect(conOtros(filas, 4)).toBe(filas)
  })

  it('cruza los préstamos con las áreas y las copias', () => {
    const materiales = [
      material(1, 'Comunicación', ['prestado']),
      material(2, 'Comunicación', ['disponible', 'disponible']),
      material(3, null, ['prestado', 'disponible', 'perdido', 'en_reparacion']),
      material(4, 'Matemática', []),
    ]
    const prestamos = [prestamo(), prestamo({ materialId: 3, grado: 4 })]
    expect(estadoDeLasCopias(materiales).map(({ valor }) => valor)).toEqual([3, 2, 1, 1])
    expect(usoPorArea(materiales, prestamos).map(({ texto }) => texto)).toEqual([
      '1 de 1',
      '1 de 2',
      '0 de 1',
    ])
    // Una ficha sin copias no se puede prestar: no es un libro que nadie pidió.
    expect(sinPedir(materiales, prestamos).map(({ id }) => id)).toEqual([2])
    expect(
      faltanCopias(materiales, [reserva(2, true), reserva(3, false)]).map(
        ({ id, esperando }) => [id, esperando],
      ),
    ).toEqual([
      [3, 1],
      [1, 0],
    ])
    expect(lecturaPorGrado(prestamos, areasPorMaterial(materiales), 1)).toMatchObject({
      columnas: ['Comunicación'],
      filas: [{ valores: [1] }, { valores: [0] }],
    })
  })

  it('reparte los atrasos por tiempo y por salón', () => {
    const morosos = agruparMorosos([
      atrasado(7),
      atrasado(8),
      atrasado(91, { personaId: 2, grado: null, seccion: null, tipoPersona: 'Docente' }),
    ])
    expect(porTiempoDeAtraso(morosos).map(({ valor }) => valor)).toEqual([1, 1, 0, 1])
    const [salon, docente] = atrasosPorSalon(morosos)
    expect(salon.valor).toBe(2)
    expect(salon.a).toBe(`/reportes?salon=${encodeURIComponent(salon.nombre)}`)
    expect(docente.a).toBeUndefined()
    expect(quienesDebenVarios(morosos, 10).map(({ id }) => id)).toEqual([1])
  })
})

it('el eje usa números redondos que cubren el máximo', () => {
  expect(marcasDelEje(0)).toEqual([0, 1])
  expect(marcasDelEje(3)).toEqual([0, 1, 2, 3])
  expect(marcasDelEje(76)).toEqual([0, 20, 40, 60, 80])
  for (const maximo of [1, 7, 41, 99, 101, 999, 12345])
    expect(marcasDelEje(maximo).at(-1)).toBeGreaterThanOrEqual(maximo)
})

afterEach(cleanup)

it('las flechas del teclado recorren los datos del gráfico', () => {
  const puntos = [
    { corto: 'ene', nombre: 'enero', valor: 1 },
    { corto: 'feb', nombre: 'febrero', valor: 4 },
  ]
  render(
    <Columnas etiqueta="Por mes" datos={puntos} unidad={['préstamo', 'préstamos']} />,
  )
  const grafico = screen.getByRole('group', { name: 'Por mes' })
  fireEvent.keyDown(grafico, { key: 'ArrowRight' })
  expect(screen.getByRole('status').textContent).toBe('1 préstamoenero')
  fireEvent.keyDown(grafico, { key: 'ArrowRight' })
  fireEvent.keyDown(grafico, { key: 'ArrowRight' })
  expect(screen.getByRole('status').textContent).toBe('4 préstamosfebrero')
  fireEvent.blur(grafico)
  expect(screen.queryByRole('status')).toBeNull()
})

describe('pantalla', () => {
  beforeEach(() => {
    datos.prestamos = []
    datos.materiales = []
    datos.reservas = []
  })
  const abrir = (ruta = '/panel') =>
    render(
      <MemoryRouter initialEntries={[ruta]}>
        <PanelPage />
      </MemoryRouter>,
    )

  it('sin libros explica por dónde empezar', () => {
    abrir()
    expect(screen.getByText('Todavía no hay libros registrados')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Registrar un libro' })).toBeTruthy()
  })

  it('con libros pero sin préstamos, todas las pestañas dicen algo útil', async () => {
    datos.materiales = [material(1, 'Arte', ['disponible'])]
    abrir()
    const usuario = userEvent.setup()
    const pestanas = within(screen.getByRole('navigation', { name: 'Gráficos' }))
    expect(screen.getByText('Lo que conviene hacer')).toBeTruthy()
    await usuario.click(pestanas.getByRole('button', { name: 'Préstamos y lectores' }))
    expect(screen.getByText('No hubo préstamos en ese tiempo')).toBeTruthy()
    await usuario.click(pestanas.getByRole('button', { name: 'Libros' }))
    expect(screen.getAllByText('No hubo préstamos en ese tiempo.')).toHaveLength(3)
    await usuario.click(pestanas.getByRole('button', { name: 'Morosos' }))
    expect(screen.getByText('Nadie tiene libros atrasados')).toBeTruthy()
  })

  it('cambiar el tiempo cambia las cifras', async () => {
    datos.materiales = [material(1, 'Arte', ['disponible'])]
    datos.prestamos = [
      prestamo({ fechaPrestamo: '2020-03-02', fechaDevolucion: '2020-03-04' }),
    ]
    abrir('/panel?tab=prestamos&periodo=30-dias')
    expect(screen.getByText('No hubo préstamos en ese tiempo')).toBeTruthy()
    await userEvent.selectOptions(screen.getByLabelText('Ver'), 'Desde el inicio')
    expect(screen.getByRole('group', { name: 'Préstamos por año' })).toBeTruthy()
  })
})
