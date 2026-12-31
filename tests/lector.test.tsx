import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { obtenerPrestamosPendientes } from '@/features/devoluciones/api'
import { consultarCopia } from '@/features/ejemplares/api'
import type { CopiaConsultada } from '@/features/ejemplares/types'
import { BotonEscanear, LectorProvider } from '@/features/lector'
import { descifrarVideo } from '@/features/lector/descifrar'
import { identificarCodigo } from '@/features/lector/identificarCodigo'
import { consultarCredencial } from '@/features/personas/api'
import type { ConsultaCredencial } from '@/features/personas/types'
import {
  obtenerMaterialesPrestables,
  obtenerPersonasActivas,
  registrarPrestamo,
} from '@/features/prestamos/api'
import { PrestamosPage } from '@/features/prestamos/PrestamosPage'

vi.mock('@/features/personas/api', () => ({ consultarCredencial: vi.fn() }))
vi.mock('@/features/ejemplares/api', () => ({ consultarCopia: vi.fn() }))
vi.mock('@/features/devoluciones/api', () => ({
  obtenerPrestamosPendientes: vi.fn(),
  registrarDevolucion: vi.fn(),
}))
vi.mock('@/features/prestamos/api', () => ({
  obtenerMaterialesPrestables: vi.fn(),
  obtenerPersonasActivas: vi.fn(),
  registrarPrestamo: vi.fn(),
  obtenerPrestamosHistoricos: vi.fn(async () => []),
}))
// jsdom no tiene cámara ni WebAssembly con video: se imita lo que el motor lee.
vi.mock('@/features/lector/descifrar', () => ({ descifrarVideo: vi.fn() }))

const ana: ConsultaCredencial = {
  persona: {
    id: 1,
    codigo: 'PER-000001',
    nombres: 'Ana',
    apellidoPaterno: 'Pérez',
    apellidoMaterno: null,
    dni: '12345678',
    tipoPersona: 'Estudiante',
    activo: true,
  },
  pendientes: 1,
  atrasados: 1,
  maxDiasAtraso: 2,
  prestamos: [
    {
      id: 15,
      codigo: 'BIB-000009',
      titulo: 'Libro prestado',
      fechaPrestamo: '2026-10-01',
      fechaLimite: '2026-10-10',
      estaAtrasado: true,
      diasAtraso: 2,
    },
  ],
}
const principito: CopiaConsultada = {
  id: 1,
  codigo: 'BIB-000001',
  titulo: 'El principito',
  ubicacion: 'Estante A, Nivel 1',
  estado: 'disponible',
  observaciones: null,
  prestamoActivo: null,
}
const prestado: CopiaConsultada = {
  ...principito,
  id: 9,
  codigo: 'BIB-000009',
  titulo: 'Libro prestado',
  estado: 'prestado',
  prestamoActivo: {
    prestamoId: 15,
    persona: 'Pérez, Ana',
    dni: '12345678',
    tipoPersona: 'Estudiante',
    fechaPrestamo: '2026-10-01',
    fechaLimite: '2026-10-10',
  },
}
const material = (id: number, titulo: string, codigos: string[]) => ({
  id,
  titulo,
  editorial: null,
  anio: null,
  tipo: 'Libro',
  categoria: null,
  autores: [],
  cantidadCopias: codigos.length,
  copias: codigos.map((codigo) => ({
    id: Number(codigo.slice(4)),
    codigo,
    titulo,
    ubicacion: null,
  })),
})

function montar(ruta: string, contenido?: React.ReactNode) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta]}>
        <LectorProvider>
          <BotonEscanear />
          <Routes>
            <Route path="/prestamos" element={<PrestamosPage />} />
            <Route path="*" element={contenido ?? <p>Otra pantalla</p>} />
          </Routes>
        </LectorProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return cliente
}

// Un lector de barras teclea todo casi al mismo tiempo sobre lo que tenga el foco.
function escanear(texto: string, final: 'Enter' | 'Tab' | null = 'Enter') {
  const destino = document.activeElement ?? document.body
  for (const key of texto) {
    const seguir = fireEvent.keyDown(destino, { key })
    if (seguir && destino instanceof HTMLInputElement)
      fireEvent.input(destino, { target: { value: destino.value + key } })
  }
  return final ? fireEvent.keyDown(destino, { key: final }) : true
}

beforeEach(() => {
  localStorage.clear()
  vi.mocked(consultarCredencial).mockImplementation(async (codigo) =>
    codigo === 'PER-000001' ? ana : null,
  )
  vi.mocked(consultarCopia).mockImplementation(
    async (codigo) => [principito, prestado].find((c) => c.codigo === codigo) ?? null,
  )
  vi.mocked(obtenerPrestamosPendientes).mockResolvedValue([
    {
      id: 15,
      codigo: 'BIB-000009',
      titulo: 'Libro prestado',
      persona: 'Pérez, Ana',
      dni: '12345678',
      tipoPersona: 'Estudiante',
      fechaPrestamo: '2026-10-01',
      fechaLimite: '2026-10-10',
    },
  ])
  vi.mocked(obtenerMaterialesPrestables).mockResolvedValue([
    material(1, 'El principito', ['BIB-000001', 'BIB-000002']),
    material(2, 'Paco Yunque', ['BIB-000003']),
  ])
  vi.mocked(obtenerPersonasActivas).mockResolvedValue([
    {
      id: 1,
      codigo: 'PER-000001',
      nombreCompleto: 'Pérez, Ana',
      dni: '12345678',
      tipo: 'Estudiante',
    },
  ])
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'mediaDevices')
})

describe('reconocer el código', () => {
  it.each([
    ['BIB-000001', 'libro', 'BIB-000001'],
    [" per'000012 ", 'persona', 'PER-000012'],
    ['bib0000123', 'libro', 'BIB-0000123'],
  ])('%s es %s', (entrada, tipo, codigo) => {
    expect(identificarCodigo(entrada)).toEqual({ tipo, codigo })
  })
  it('distingue el código de la editorial de uno ajeno', () => {
    expect(identificarCodigo('978-612-345-678-8')).toEqual({
      tipo: 'isbn',
      codigo: '9786123456788',
    })
    // El último es un ISBN con un número equivocado.
    for (const ajeno of ['', 'BIB-12', 'XBIB-000001', '7751234567890', '9786123456789'])
      expect(identificarCodigo(ajeno)).toMatchObject({
        tipo: 'desconocido',
        motivo: expect.stringMatching(/no es de la biblioteca/),
      })
  })
})

describe('lector de barras USB o Bluetooth', () => {
  it('desde cualquier pantalla muestra el libro y permite empezar su préstamo', async () => {
    montar('/')
    escanear('BIB-000001')
    expect(await screen.findByText('El principito')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Libro escaneado' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Prestar este libro' }))
    expect(await screen.findByRole('button', { name: 'Material elegido' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Seleccionada: BIB-000001/ })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Libro escaneado' })).toBeNull()
  })

  it('muestra a la persona, sus atrasos y el enlace para devolver', async () => {
    montar('/')
    escanear("per'000001", 'Tab')
    expect(await screen.findByText('Préstamos pendientes: 1. Atrasados: 1.')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Devolver BIB-000009' }).getAttribute('href'),
    ).toBe('/prestamos?tab=devolver&prestamoId=15')
  })

  it('no ensucia el campo que se estaba llenando ni pulsa botones con su Enter', async () => {
    const enviar = vi.fn((evento: React.FormEvent) => evento.preventDefault())
    montar(
      '/',
      <form onSubmit={enviar}>
        <input aria-label="Título" defaultValue="Mi texto" />
        <button>Guardar</button>
      </form>,
    )
    const campo = screen.getByLabelText('Título') as HTMLInputElement
    campo.focus()
    expect(escanear('BIB-000001')).toBe(false)
    expect(campo.value).toBe('Mi texto')
    expect(await screen.findByText('El principito')).toBeTruthy()
    expect(enviar).not.toHaveBeenCalled()
  })

  it('funciona aunque el lector no envíe Enter', async () => {
    montar('/')
    escanear('BIB-000001', null)
    expect(await screen.findByText('El principito')).toBeTruthy()
  })

  it('no confunde a una persona que escribe con un lector', async () => {
    montar('/', <input aria-label="Notas" />)
    const campo = screen.getByLabelText('Notas') as HTMLInputElement
    campo.focus()
    const reloj = vi.spyOn(Event.prototype, 'timeStamp', 'get')
    let ahora = 1000
    reloj.mockImplementation(() => ahora)
    for (const key of 'BIB-000001') {
      ahora += 180
      fireEvent.keyDown(campo, { key })
      fireEvent.input(campo, { target: { value: campo.value + key } })
    }
    ahora += 180
    expect(fireEvent.keyDown(campo, { key: 'Enter' })).toBe(true)
    reloj.mockRestore()
    await act(() => new Promise((listo) => setTimeout(listo, 150)))
    expect(campo.value).toBe('BIB-000001')
    expect(consultarCopia).not.toHaveBeenCalled()
  })

  it('avisa si el código no es de la biblioteca o no existe', async () => {
    montar('/')
    escanear('9786123456788')
    expect(await screen.findByText(/código de la editorial/)).toBeTruthy()
    escanear('BIB-999999')
    expect(await screen.findByText(/No existe un libro con ese código/)).toBeTruthy()
    escanear('PER-999999')
    expect(await screen.findByText(/No existe una persona con ese código/)).toBeTruthy()
  })
})

describe('mostrador', () => {
  it('con una persona y un libro escaneados ofrece prestar directamente', async () => {
    montar('/prestamos?tab=historial')
    const usuario = userEvent.setup()
    const campo = screen.getByLabelText('Código de libro, credencial o DNI')
    fireEvent.change(campo, { target: { value: 'per-000001' } })
    await usuario.click(screen.getByRole('button', { name: 'Consultar' }))
    await screen.findByText('Préstamos pendientes: 1. Atrasados: 1.')
    escanear('BIB-000001')
    await usuario.click(
      await screen.findByRole('button', { name: 'Prestar a Ana Pérez' }),
    )
    expect(await screen.findByRole('button', { name: 'Revisar préstamo' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Seleccionada: BIB-000001/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Persona elegida' })).toBeTruthy()
    expect(screen.getByText(/tiene 1 préstamo atrasado/)).toBeTruthy()
  })

  it('no permite prestar a una persona inactiva', async () => {
    vi.mocked(consultarCredencial).mockResolvedValue({
      ...ana,
      persona: { ...ana.persona, activo: false },
    })
    montar('/prestamos?tab=historial')
    escanear('PER-000001')
    await screen.findByText(/Esta persona está inactiva/)
    const boton = screen.getByRole('button', { name: 'Prestar a esta persona' })
    expect((boton as HTMLButtonElement).disabled).toBe(true)
  })

  it('rechaza en el campo un código que no es de la biblioteca', async () => {
    montar('/prestamos?tab=historial')
    const campo = screen.getByLabelText('Código de libro, credencial o DNI')
    fireEvent.change(campo, { target: { value: 'hola' } })
    await userEvent.click(screen.getByRole('button', { name: 'Consultar' }))
    expect(screen.getByText(/no es de la biblioteca/)).toBeTruthy()
    expect(consultarCopia).not.toHaveBeenCalled()
  })

  it('vuelve a consultar el mismo código y no roba el foco al actualizar datos', async () => {
    const cliente = montar('/prestamos?tab=historial')
    escanear('PER-000001')
    const resultado = await screen.findByRole('region', { name: 'Resultado del escaneo' })
    await waitFor(() => expect(document.activeElement).toBe(resultado))
    const campo = screen.getByLabelText('Código de libro, credencial o DNI')
    campo.focus()
    await act(() => cliente.invalidateQueries({ queryKey: ['credenciales'] }))
    expect(document.activeElement).toBe(campo)
    const llamadas = vi.mocked(consultarCredencial).mock.calls.length
    escanear('PER-000001')
    await waitFor(() =>
      expect(vi.mocked(consultarCredencial).mock.calls.length).toBeGreaterThan(llamadas),
    )
  })
})

describe('préstamo y devolución con lector', () => {
  it('elige libro, segunda copia y persona, y no registra nada sin confirmar', async () => {
    montar('/prestamos?tab=prestar')
    await screen.findByText('Paco Yunque')
    escanear('BIB-000002')
    escanear('BIB-000001')
    escanear('PER-000001')
    expect(screen.getByRole('button', { name: /Seleccionada: BIB-000001/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Seleccionada: BIB-000002/ })).toBeTruthy()
    expect(
      (screen.getByLabelText('Cantidad de copias a prestar') as HTMLInputElement).value,
    ).toBe('2')
    // Un libro distinto no reemplaza lo que ya se eligió.
    escanear('BIB-000003')
    expect(await screen.findByText(/ya elegiste «El principito»/)).toBeTruthy()
    const usuario = userEvent.setup()
    await usuario.click(screen.getByRole('button', { name: 'Revisar préstamo' }))
    await screen.findByRole('button', { name: 'Sí, registrar préstamo' })
    // Con la confirmación abierta, otro escaneo no cambia nada ni la acepta.
    expect(escanear('BIB-000003')).toBe(false)
    expect(registrarPrestamo).not.toHaveBeenCalled()
    vi.mocked(registrarPrestamo).mockResolvedValue({
      codigos: ['BIB-000002', 'BIB-000001'],
      titulo: 'El principito',
      persona: 'Pérez, Ana',
      fechaPrestamo: '2026-10-31',
      fechaLimite: null,
    })
    await usuario.click(screen.getByRole('button', { name: 'Sí, registrar préstamo' }))
    await screen.findByText('Préstamo registrado')
    expect(vi.mocked(registrarPrestamo).mock.calls[0][0]).toMatchObject({
      ejemplarIds: [2, 1],
      personaId: 1,
    })
    // El siguiente escaneo empieza otro préstamo, sin arrastrar el anterior.
    escanear('BIB-000003')
    expect(
      await screen.findByRole('button', { name: /Seleccionada: BIB-000003/ }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Persona elegida' })).toBeNull()
  })

  it('en Prestar, un libro que ya está prestado muestra quién lo tiene', async () => {
    montar('/prestamos?tab=prestar')
    await screen.findByText('Paco Yunque')
    escanear('BIB-000009')
    expect(await screen.findByText('Pérez, Ana (Estudiante)')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Registrar devolución' })).toBeTruthy()
  })

  it('en Devolver, escanear el libro abre su confirmación', async () => {
    montar('/prestamos?tab=devolver')
    await screen.findByText('Libro prestado')
    escanear('BIB-000009')
    expect(
      await screen.findByRole('button', { name: 'Sí, registrar devolución' }),
    ).toBeTruthy()
  })
})

describe('cámara', () => {
  const pista = {
    stop: vi.fn(),
    getSettings: () => ({ deviceId: 'web', facingMode: 'user' }),
    onended: null,
  }
  const flujo = { getTracks: () => [pista], getVideoTracks: () => [pista] }
  const camaras = [
    { kind: 'videoinput', deviceId: 'web', label: 'Cámara de la laptop' },
    { kind: 'videoinput', deviceId: 'cel', label: 'Cámara trasera' },
    { kind: 'audioinput', deviceId: 'mic', label: 'Micrófono' },
  ]
  const getUserMedia = vi.fn()
  const conectar = () => {
    getUserMedia.mockReset().mockResolvedValue(flujo)
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia, enumerateDevices: async () => camaras },
    })
    Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
      configurable: true,
      value: null,
      writable: true,
    })
    HTMLMediaElement.prototype.play = async () => {}
  }

  it('lee el código, apaga la cámara y muestra el resultado', async () => {
    conectar()
    vi.mocked(descifrarVideo).mockResolvedValueOnce([]).mockResolvedValue(['BIB-000001'])
    montar('/')
    await userEvent.click(screen.getByRole('button', { name: 'Escanear' }))
    expect(await screen.findByText('El principito')).toBeTruthy()
    expect(pista.stop).toHaveBeenCalled()
    expect(screen.queryByLabelText('Imagen de la cámara')).toBeNull()
    expect(getUserMedia.mock.calls[0][0].video.facingMode).toEqual({
      ideal: 'environment',
    })
  })

  it('permite elegir otra cámara y la recuerda; si se desconectó, usa otra', async () => {
    conectar()
    vi.mocked(descifrarVideo).mockResolvedValue(['9786123456788'])
    montar('/')
    const usuario = userEvent.setup()
    await usuario.click(screen.getByRole('button', { name: 'Escanear' }))
    const selector = await screen.findByLabelText('Cámara')
    expect(selector.querySelectorAll('option[value]:not([value=""])')).toHaveLength(2)
    expect(await screen.findByText(/código de la editorial/)).toBeTruthy()
    await usuario.selectOptions(selector, 'cel')
    await waitFor(() =>
      expect(getUserMedia.mock.lastCall?.[0].video.deviceId).toEqual({ exact: 'cel' }),
    )
    await usuario.click(screen.getByRole('button', { name: 'Cerrar ventana' }))
    getUserMedia
      .mockRejectedValueOnce(new DOMException('', 'OverconstrainedError'))
      .mockResolvedValue(flujo)
    await usuario.click(screen.getByRole('button', { name: 'Escanear' }))
    await screen.findByText(/Acerca el código/)
    expect(getUserMedia.mock.calls.at(-2)?.[0].video.deviceId).toEqual({ exact: 'cel' })
    expect(getUserMedia.mock.lastCall?.[0].video.deviceId).toBeUndefined()
  })

  it.each([
    ['NotAllowedError', /No hay permiso/],
    ['NotFoundError', /No se encontró ninguna cámara/],
    ['NotReadableError', /Otro programa está usando la cámara/],
  ])('explica el problema %s y permite reintentar', async (nombre, mensaje) => {
    conectar()
    vi.mocked(descifrarVideo).mockResolvedValue(['BIB-000001'])
    getUserMedia.mockRejectedValueOnce(new DOMException('', nombre))
    montar('/')
    await userEvent.click(screen.getByRole('button', { name: 'Escanear' }))
    expect(await screen.findByText(mensaje)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('El principito')).toBeTruthy()
  })

  it('sin conexión segura lo explica y deja escribir el código', async () => {
    montar('/')
    const usuario = userEvent.setup()
    await usuario.click(screen.getByRole('button', { name: 'Escanear' }))
    expect(await screen.findByText(/dirección segura \(https\)/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Código de libro, credencial o DNI'), {
      target: { value: 'BIB-000001' },
    })
    await usuario.click(screen.getByRole('button', { name: 'Consultar' }))
    expect(await screen.findByText('El principito')).toBeTruthy()
  })
})
