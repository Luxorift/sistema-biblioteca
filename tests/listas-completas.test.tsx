import { expect, it, vi } from 'vitest'
import { coincide } from '@/lib/texto'
import { traerTodo } from '@/lib/traerTodo'

// Imita a Supabase: nunca entrega más filas que su límite y no avisa del recorte.
function servidor(total: number, limite: number) {
  const filas = Array.from({ length: total }, (_, id) => ({ id }))
  return vi.fn(async (desde: number, hasta: number) => ({
    data: filas.slice(desde, Math.min(hasta + 1, desde + limite)),
    error: null,
    count: total,
  }))
}

it.each([
  [0, 1000],
  [1000, 1000],
  [2925, 1000],
  [2925, 100],
])(
  'trae las %i filas aunque el servidor entregue %i por consulta',
  async (total, limite) => {
    const filas = await traerTodo<{ id: number }>(servidor(total, limite))
    expect(filas.map(({ id }) => id)).toEqual(
      Array.from({ length: total }, (_, id) => id),
    )
  },
)

it('informa el error de cualquier página en lugar de mostrar una lista incompleta', async () => {
  const pedir = servidor(2500, 1000)
  const conFallo = async (desde: number, hasta: number) =>
    desde === 0
      ? pedir(desde, hasta)
      : { data: null, error: new Error('Sin conexión'), count: null }
  await expect(traerTodo(conFallo)).rejects.toThrow('Sin conexión')
})

it('busca sin importar tildes, mayúsculas ni el signo que envíe el lector', () => {
  expect(coincide('Gabriel García Márquez', 'garcia marquez')).toBe(true)
  expect(coincide('BIB-000001', "bib'000001")).toBe(true)
  expect(coincide('BIB-000001', 'BIB-000002')).toBe(false)
  expect(coincide('Cualquier título', '  ')).toBe(true)
  expect(coincide('BIB-000002 García, Rosa 40000001', 'BIB-000001')).toBe(false)
  for (const busqueda of ['rosa garcia', 'garcia rosa', 'García López, Rosa'])
    expect(coincide('García López, Rosa Elena', busqueda)).toBe(true)
  expect(coincide('García López, Rosa Elena', 'rosa quispe')).toBe(false)
})
