import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { AvisoSinConexion } from '@/components/layout/AvisoSinConexion'
import { AuthContext, type AuthContextValue } from '@/features/auth/AuthContext'
import { sesionGuardada } from '@/features/auth/sesionGuardada'
import { CatalogoPublicoPage } from '@/features/catalogo-publico'
import type { EjemplarDetallado } from '@/features/ejemplares'
import { InventarioPage } from '@/features/inventario'
import { compararInventario } from '@/features/inventario/compararInventario'
import { LectorProvider, useLector } from '@/features/lector'
import type { CodigoEscaneado } from '@/features/lector/identificarCodigo'
import { AgregarMaterialPage } from '@/features/materiales/AgregarMaterialPage'
import { buscarLibroPorIsbn } from '@/features/materiales/buscarLibroPorIsbn'
import { ConstanciaPage } from '@/features/personas/ConstanciaPage'
import { PasarDeGradoPage } from '@/features/personas/PasarDeGradoPage'
import type { PrestamoHistorico } from '@/features/prestamos'
import { ListaMorosos } from '@/features/reportes/components/ListaMorosos'
import { AvisoReservas, ReservasPage } from '@/features/reservas'
import { fechaBiblioteca } from '@/lib/fechas'
import { leerIsbn } from '@/lib/isbn'
import { esFaltaDeConexion } from '@/lib/sinConexion/conexion'
import { ThemeProvider } from '@/lib/theme'
import { enlaceWhatsApp, limpiarCelular } from '@/lib/whatsapp'

vi.mock('@/lib/env', () => ({ env: { supabaseUrl: 'http://base.test' } }))

// Se simula solo Supabase, con filtros por igualdad para distinguir unas filas de otras.
const remoto = vi.hoisted(() => ({
  tablas: {} as Record<string, Record<string, unknown>[]>,
  rpc: {} as Record<string, (datos: Record<string, unknown>) => unknown>,
  llamadas: [] as [string, unknown][],
}))
vi.mock('@/lib/supabase', () => {
  const from = (tabla: string) => {
    let filas = remoto.tablas[tabla] ?? []
    let unica = false
    const cadena: Record<string, unknown> = {
      eq: (columna: string, valor: unknown) => {
        filas = filas.filter((fila) => fila[columna] === valor)
        return cadena
      },
      insert: (datos: unknown) => {
        remoto.llamadas.push([`crear ${tabla}`, datos])
        return cadena
      },
      then: (listo: (valor: unknown) => unknown) =>
        Promise.resolve({
          data: unica ? (filas[0] ?? null) : filas,
          count: filas.length,
          error: null,
        }).then(listo),
    }
    for (const metodo of ['select', 'is', 'in', 'not', 'order', 'range', 'limit'])
      cadena[metodo] = () => cadena
    for (const metodo of ['single', 'maybeSingle'])
      cadena[metodo] = () => {
        unica = true
        return cadena
      }
    return cadena
  }
  const rpc = async (nombre: string, datos: Record<string, unknown> = {}) => {
    remoto.llamadas.push([nombre, datos])
    const respuesta = remoto.rpc[nombre]?.(datos) ?? null
    return respuesta instanceof Error
      ? { data: null, error: Object.assign(respuesta, { code: 'BL001' }) }
      : { data: respuesta, error: null }
  }
  return { supabase: { from, rpc } }
})
const pedidos = (nombre: string) =>
  remoto.llamadas.filter(([llamada]) => llamada === nombre).map(([, datos]) => datos)

const lector = { leer: (codigo: CodigoEscaneado) => void codigo }
function Escaner() {
  const { recibir } = useLector()
  useEffect(() => void (lector.leer = recibir), [recibir])
  return null
}
const escanear = (codigo: CodigoEscaneado) => act(async () => lector.leer(codigo))

function montar(elemento: React.ReactNode, ruta = '/') {
  const auth = {
    session: { user: { id: 'u' } },
    perfil: { id: 'u', nombre: 'Rosa Díaz', rol: 'admin', activo: true },
  } as unknown as AuthContextValue
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <AuthContext.Provider value={auth}>
      <QueryClientProvider client={cliente}>
        <MemoryRouter initialEntries={[ruta]}>
          <ThemeProvider>
            <LectorProvider>
              <Escaner />
              {elemento}
            </LectorProvider>
          </ThemeProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  )
}

const ana = {
  id: 1,
  codigo: 'PER-000001',
  nombres: 'Ana',
  apellido_paterno: 'Pérez',
  apellido_materno: null,
  dni: '12345678',
  tipo_persona_id: 1,
  tipo_persona: 'Alumno',
  grado: 9,
  seccion: 'B',
  celular: '987654321',
  correo: null,
  activo: true,
}
const credencial = (pendientes: number) => ({
  persona: ana,
  resumen: {
    prestamos_pendientes: pendientes,
    prestamos_atrasados: 0,
    max_dias_atraso: 0,
  },
  prestamos_pendientes: [],
})

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  remoto.tablas = {
    ubicaciones: [
      { id: 1, estante: 'A', nivel: 1 },
      { id: 2, estante: 'B', nivel: 2 },
    ],
    materiales: [
      { id: 1, titulo: 'Paco Yunque', tipo_material_id: 1, isbn: '9780140328721' },
      { id: 2, titulo: 'Los ríos profundos', tipo_material_id: 1, isbn: null },
    ],
    ejemplares: [
      {
        id: 1,
        codigo: 'BIB-000001',
        material_id: 1,
        ubicacion_id: 1,
        estado: 'disponible',
      },
      {
        id: 2,
        codigo: 'BIB-000002',
        material_id: 2,
        ubicacion_id: 2,
        estado: 'disponible',
      },
      {
        id: 3,
        codigo: 'BIB-000003',
        material_id: 2,
        ubicacion_id: 1,
        estado: 'disponible',
      },
    ],
    tipos_material: [{ id: 1, nombre: 'Libro' }],
    tipos_persona: [{ id: 1, nombre: 'Alumno' }],
  }
  remoto.rpc = {
    consultar_credencial: () => credencial(0),
    reservas_pendientes: () => [],
  }
  remoto.llamadas = []
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  onlineManager.setOnline(true)
})

describe('avisos y salones', () => {
  it('limpia el celular y prepara el enlace de WhatsApp', () => {
    expect(limpiarCelular('+51 987-654-321')).toBe('987654321')
    expect(limpiarCelular('519876543')).toBe('519876543')
    expect(enlaceWhatsApp('987654321', '¿Qué tal? & más')).toBe(
      'https://wa.me/51987654321?text=%C2%BFQu%C3%A9%20tal%3F%20%26%20m%C3%A1s',
    )
  })

  it('los morosos se filtran por salón y solo se avisa a quien tiene celular', async () => {
    const atraso = (cambios: Partial<PrestamoHistorico>) =>
      ({
        id: 1,
        materialId: 1,
        personaId: 1,
        codigo: 'BIB-000001',
        titulo: 'Paco Yunque',
        persona: 'Pérez Soto, Ana',
        dni: '12345678',
        tipoPersona: 'Alumno',
        grado: 9,
        seccion: 'B',
        celular: '987654321',
        fechaPrestamo: '2026-01-01',
        fechaLimite: '2026-01-10',
        fechaDevolucion: null,
        estaAtrasado: true,
        diasAtraso: 3,
        anulado: false,
        motivoAnulacion: null,
        ...cambios,
      }) as PrestamoHistorico
    montar(
      <ListaMorosos
        prestamos={[
          atraso({}),
          atraso({ id: 2, personaId: 2, persona: 'Soto, Eva', grado: 3, celular: null }),
        ]}
      />,
    )
    const salon = screen.getByLabelText('Salón') as HTMLSelectElement
    expect([...salon.options].map(({ text }) => text)).toEqual([
      'Todos los salones',
      '3.° B de primaria',
      '3.° B de secundaria',
    ])
    await userEvent.selectOptions(salon, '3.° B de secundaria')
    expect(screen.queryByText('Soto, Eva')).toBeNull()
    const aviso = screen.getByRole('link', { name: /WhatsApp a Pérez Soto, Ana/ })
    const texto = new URL(aviso.getAttribute('href')!).searchParams.get('text')
    expect(texto).toContain('Ana Pérez Soto tiene pendiente')
    expect(texto).toContain('Paco Yunque (debía devolverse el 10/01/2026)')
    // El documento no hace falta para reclamar un libro.
    expect(texto).not.toContain('12345678')
    await userEvent.selectOptions(salon, '3.° B de primaria')
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
  })

  it('al pasar de grado egresa el último, avisa si ya se hizo y pide confirmar', async () => {
    remoto.tablas.personas = [
      { id: 1, activo: true, grado: 5 },
      { id: 2, activo: true, grado: 6 },
      { id: 3, activo: true, grado: 6 },
      { id: 4, activo: false, grado: 6 },
    ]
    remoto.tablas.pases_grado = [{ id: 1, hecho_en: new Date().toISOString() }]
    remoto.rpc.pasar_de_grado = () => ({ cambiadas: 1, egresadas: 1, deudoras: 1 })
    montar(<PasarDeGradoPage />)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Revisar y pasar de grado' }),
    )
    expect(pedidos('pasar_de_grado')).toEqual([])
    const dialogo = screen.getByRole('dialog')
    expect(within(dialogo).getByText('1 alumno')).toBeTruthy()
    expect(within(dialogo).getByText('2 alumnos')).toBeTruthy()
    expect(within(dialogo).getByText(/ya se pasó de grado/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Sí, pasar de grado' }))
    expect(await screen.findByText(/sigue activo porque todavía debe/)).toBeTruthy()
    expect(pedidos('pasar_de_grado')).toEqual([
      {
        p_cambios: [
          { origen: 5, destino: 6 },
          { origen: 6, destino: null },
        ],
      },
    ])
  })
})

describe('constancia de no adeudo', () => {
  it('solo se da a quien no debe nada', async () => {
    montar(<ConstanciaPage />, '/constancia?codigo=PER-000001')
    const constancia = await screen.findByRole('article', { name: /no adeudo/ })
    expect(constancia.textContent).toContain('Ana Pérez')
    expect(constancia.textContent).toContain('3.° B de secundaria')
    expect(constancia.textContent).toContain('Rosa Díaz')
    await userEvent.type(screen.getByLabelText('Nombre de la escuela'), 'I.E. 1234')
    expect(constancia.textContent).toContain('I.E. 1234')
    remoto.rpc.consultar_credencial = () => credencial(1)
    await escanear({ tipo: 'persona', codigo: 'PER-000002' })
    expect(await screen.findByText(/Todavía no se puede dar la constancia/)).toBeTruthy()
    expect(screen.queryByRole('article')).toBeNull()
  })

  it('sin internet no se da: podría deber algo que este equipo no sabe', async () => {
    onlineManager.setOnline(false)
    montar(<ConstanciaPage />, '/constancia?codigo=PER-000001')
    expect(await screen.findByText(/No se pudo revisar si debe/)).toBeTruthy()
    expect(screen.queryByRole('article')).toBeNull()
  })
})

const copia = (id: number, cambios: Partial<EjemplarDetallado> = {}) =>
  ({
    id,
    codigo: `BIB-00000${id}`,
    ubicacionId: 1,
    estado: 'disponible',
    ...cambios,
  }) as EjemplarDetallado

describe('inventario', () => {
  it('distingue lo que falta, lo mal puesto y lo que figura prestado', () => {
    const copias = [
      copia(1),
      copia(2),
      copia(3, { ubicacionId: 2 }),
      copia(4, { estado: 'prestado' }),
      copia(5, { estado: 'prestado' }),
      copia(6, { ubicacionId: 3 }),
      copia(7, { estado: 'baja' }),
      copia(8, { ubicacionId: null }),
    ]
    const lecturas = [1, 3, 5, 8].map((ejemplarId) => ({ ejemplarId, ubicacionId: 1 }))
    const ids = (lista: EjemplarDetallado[]) => lista.map(({ id }) => id)
    const resultado = compararInventario(copias, lecturas)
    expect(resultado.esperadas).toBe(2)
    expect(ids(resultado.enSuSitio)).toEqual([1])
    expect(ids(resultado.faltan)).toEqual([2])
    expect(ids(resultado.enOtroSitio.map((fila) => fila.copia))).toEqual([3, 8])
    expect(ids(resultado.estadoEquivocado)).toEqual([5])
    expect(ids(resultado.prestadas)).toEqual([4])
    // Lo que apareció en otro estante no falta en el suyo.
    expect(ids(compararInventario(copias, lecturas, 2).faltan)).toEqual([])
    expect(ids(compararInventario(copias, lecturas, 3).faltan)).toEqual([6])
  })

  it('guarda cada libro escaneado y dice si está en su sitio', async () => {
    remoto.tablas.inventarios = [
      { id: 5, iniciado_en: '2026-12-01T15:00:00Z', cerrado_en: null },
    ]
    montar(<InventarioPage />)
    const estante = await screen.findByLabelText('Estante y nivel que vas a revisar')
    await escanear({ tipo: 'libro', codigo: 'BIB-000001' })
    expect(pedidos('registrar_lectura')).toEqual([])
    await userEvent.selectOptions(estante, '1')
    await escanear({ tipo: 'libro', codigo: 'BIB-000001' })
    expect(await screen.findByText(/Paco Yunque: está en su sitio/)).toBeTruthy()
    await escanear({ tipo: 'libro', codigo: 'BIB-000002' })
    expect(await screen.findByText(/su sitio es Estante B, Nivel 2/)).toBeTruthy()
    await escanear({ tipo: 'persona', codigo: 'PER-000001' })
    expect(await screen.findByText(/es una credencial/)).toBeTruthy()
    await escanear({ tipo: 'libro', codigo: 'BIB-000009' })
    expect(await screen.findByText(/no existe ningún libro/)).toBeTruthy()
    expect(pedidos('registrar_lectura')).toEqual([
      { p_inventario_id: 5, p_ejemplar_id: 1, p_ubicacion_id: 1 },
      { p_inventario_id: 5, p_ejemplar_id: 2, p_ubicacion_id: 1 },
    ])
    const faltan = screen.getByRole('region', { name: 'Faltan' })
    expect(within(faltan).getByText('BIB-000003')).toBeTruthy()
    const cambiados = screen.getByRole('region', { name: 'En otro sitio' })
    expect(
      within(cambiados).getByRole('button', { name: 'Registrar en Estante A, Nivel 1' }),
    ).toBeTruthy()
  })
})

describe('registro por ISBN', () => {
  const responder = (respuestas: Record<string, unknown>) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async (direccion: string) => {
        const clave = Object.keys(respuestas).find((parte) => direccion.includes(parte))
        if (!clave || respuestas[clave] === null) throw new TypeError('Failed to fetch')
        return new Response(JSON.stringify(respuestas[clave]))
      }),
    )

  it('valida el ISBN y convierte el antiguo de 10 cifras', () => {
    expect(leerIsbn('978-0-14-032872-1')).toBe('9780140328721')
    expect(leerIsbn('0-14-032872-6')).toBe('9780140328721')
    expect(leerIsbn('080442957X')).toBe('9780804429573')
    for (const malo of ['', '9780140328722', '0140328725', '7751234567890'])
      expect(leerIsbn(malo)).toBeNull()
  })

  it('consulta el segundo catálogo si el primero no lo tiene o no responde', async () => {
    const google = {
      items: [
        {
          volumeInfo: {
            title: 'Paco Yunque',
            authors: ['César Vallejo'],
            publishedDate: '1951-05',
          },
        },
      ],
    }
    const esperado = {
      titulo: 'Paco Yunque',
      autores: ['César Vallejo'],
      editorial: '',
      anio: 1951,
    }
    responder({ openlibrary: {}, googleapis: google })
    expect(await buscarLibroPorIsbn('9780140328721')).toEqual(esperado)
    responder({ openlibrary: null, googleapis: google })
    expect(await buscarLibroPorIsbn('9780140328721')).toEqual(esperado)
    responder({ openlibrary: {}, googleapis: null })
    expect(await buscarLibroPorIsbn('9780140328721')).toBeNull()
    responder({ openlibrary: null, googleapis: null })
    await expect(buscarLibroPorIsbn('9780140328721')).rejects.toThrow()
  })

  it('completa la ficha al escanear y ofrece copias si el libro ya está', async () => {
    responder({
      openlibrary: {
        'ISBN:9786123456788': {
          title: 'La ciudad y los perros',
          authors: [{ name: 'Mario Vargas Llosa' }],
          publishers: [{ name: 'Alfaguara' }],
          publish_date: 'March 2010',
        },
      },
    })
    montar(<AgregarMaterialPage />)
    await screen.findByLabelText('Título')
    await escanear({ tipo: 'isbn', codigo: '9786123456788' })
    await waitFor(() =>
      expect((screen.getByLabelText('Título') as HTMLInputElement).value).toBe(
        'La ciudad y los perros',
      ),
    )
    const valor = (campo: string | RegExp) =>
      (screen.getByLabelText(campo) as HTMLInputElement).value
    expect(valor('Autor 1')).toBe('Mario Vargas Llosa')
    expect(valor(/^Editorial/)).toBe('Alfaguara')
    expect(valor(/^Año/)).toBe('2010')
    expect(valor(/^ISBN de la ficha/)).toBe('9786123456788')
    await escanear({ tipo: 'isbn', codigo: '9780140328721' })
    expect(await screen.findByText('Agregar copias a Paco Yunque')).toBeTruthy()
  })

  it('en otra pantalla explica qué es ese código', async () => {
    montar(<p>Otra pantalla</p>)
    await escanear({ tipo: 'isbn', codigo: '9780140328721' })
    expect(await screen.findByText(/código de la editorial\. Escanea/)).toBeTruthy()
    expect(
      screen.getByRole('link', { name: /Registrar este libro/ }).getAttribute('href'),
    ).toBe('/materiales?tab=agregar&isbn=9780140328721')
  })
})

describe('reservas', () => {
  const reserva = (cambios: Record<string, unknown> = {}) => ({
    ...ana,
    id: 1,
    creada_en: '2026-12-01T15:00:00Z',
    material_id: 1,
    titulo: 'Paco Yunque',
    turno: 1,
    copias_disponibles: ['BIB-000001'],
    persona_id: 1,
    ...cambios,
  })

  it('reserva para la persona escaneada y muestra el motivo si no se puede', async () => {
    montar(<ReservasPage />)
    await userEvent.type(await screen.findByLabelText(/^Material: título/), 'rios')
    await userEvent.click(
      await screen.findByRole('button', { name: /Los ríos profundos/ }),
    )
    expect(screen.getByText(/puedes prestarlo ahora/)).toBeTruthy()
    await escanear({ tipo: 'persona', codigo: 'PER-000001' })
    const guardar = screen.getByRole('button', { name: 'Guardar reserva' })
    await waitFor(() => expect((guardar as HTMLButtonElement).disabled).toBe(false))
    remoto.rpc.reservar_material = () =>
      new Error('Esta persona ya reservó este material.')
    await userEvent.click(guardar)
    expect(await screen.findByText('Esta persona ya reservó este material.')).toBeTruthy()
    remoto.rpc.reservar_material = () => 9
    await userEvent.click(guardar)
    expect(await screen.findByText(/Ana Pérez reservó/)).toBeTruthy()
    expect(pedidos('reservar_material').at(-1)).toEqual({
      p_material_id: 2,
      p_persona_id: 1,
    })
  })

  it('separa lo listo para recoger y pide confirmar para cancelar', async () => {
    remoto.rpc.reservas_pendientes = () => [
      reserva(),
      reserva({
        id: 2,
        turno: 2,
        persona_id: 2,
        nombres: 'Luis',
        apellido_paterno: 'Soto',
      }),
    ]
    montar(<ReservasPage />)
    const listas = await screen.findByRole('region', { name: 'Listas para recoger' })
    expect(within(listas).getByRole('link', { name: /WhatsApp a Ana/ })).toBeTruthy()
    const espera = screen.getByRole('region', { name: 'En espera' })
    expect(within(espera).getByText('En espera · turno 2')).toBeTruthy()
    expect(within(espera).queryByRole('link', { name: /WhatsApp/ })).toBeNull()
    await userEvent.click(
      within(espera).getByRole('button', { name: 'Cancelar reserva' }),
    )
    expect(pedidos('cancelar_reserva')).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Sí, cancelar reserva' }))
    await waitFor(() =>
      expect(pedidos('cancelar_reserva')).toEqual([{ p_reserva_id: 2 }]),
    )
  })

  it('al prestar avisa solo si no alcanza para quien tiene el turno', async () => {
    remoto.rpc.reservas_pendientes = () => [reserva()]
    montar(
      <>
        <section aria-label="a otro">
          <AvisoReservas materialId={1} personaId={2} disponibles={1} />
        </section>
        <section aria-label="a quien reservó">
          <AvisoReservas materialId={1} personaId={1} disponibles={1} />
        </section>
        <section aria-label="con más copias">
          <AvisoReservas materialId={1} personaId={2} disponibles={2} />
        </section>
      </>,
    )
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'a otro' }).textContent).toMatch(
      /Ana Pérez/,
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })
})

describe('consulta pública', () => {
  const libro = {
    id: 1,
    titulo: 'Los ríos profundos',
    tipo: 'Libro',
    categoria: 'Comunicación',
    editorial: null,
    anio: 1958,
    autores: ['José María Arguedas'],
    copias: 2,
    disponibles: 1,
  }

  it('busca sin cuenta por título o autor', async () => {
    remoto.rpc.catalogo_publico = () => [
      libro,
      { ...libro, id: 2, titulo: 'Paco Yunque', autores: [], disponibles: 0 },
    ]
    montar(<CatalogoPublicoPage />)
    expect(await screen.findByText('Disponible: 1 de 2')).toBeTruthy()
    expect(screen.getByText(/Prestado/)).toBeTruthy()
    await userEvent.type(screen.getByLabelText('Título o autor'), 'jose maria')
    expect(screen.getByText('1 libro encontrado.')).toBeTruthy()
    expect(screen.queryByText('Paco Yunque')).toBeNull()
  })

  it('lo explica cuando el administrador la apagó', async () => {
    montar(<CatalogoPublicoPage />)
    expect(await screen.findByText('La consulta no está disponible')).toBeTruthy()
  })
})

describe('sin internet', () => {
  it('reconoce la falta de conexión y avisa', () => {
    expect(esFaltaDeConexion(new TypeError('Failed to fetch'))).toBe(true)
    expect(esFaltaDeConexion({ message: 'TypeError: Load failed' })).toBe(true)
    expect(esFaltaDeConexion({ message: 'TimeoutError: signal timed out' })).toBe(true)
    expect(esFaltaDeConexion({ code: '42501', message: 'permission denied' })).toBe(false)
    render(<AvisoSinConexion />)
    expect(screen.queryByRole('status')).toBeNull()
    act(() => onlineManager.setOnline(false))
    expect(screen.getByRole('status').textContent).toMatch(/no prestar, devolver/)
  })

  it('recupera la sesión que Supabase conserva, si la hay', () => {
    expect(sesionGuardada()).toBeNull()
    localStorage.setItem('sb-prueba-auth-token', '{roto')
    expect(sesionGuardada()).toBeNull()
    localStorage.setItem('sb-prueba-auth-token', '{"user":{"id":"u"}}')
    expect(sesionGuardada()?.user.id).toBe('u')
  })
})

it('la fecha de la constancia es la de hoy en Perú', async () => {
  montar(<ConstanciaPage />, '/constancia?codigo=PER-000001')
  const [anio, mes, dia] = fechaBiblioteca().split('-')
  const constancia = await screen.findByRole('article')
  expect(constancia.textContent).toContain(`${dia}/${mes}/${anio}`)
})
