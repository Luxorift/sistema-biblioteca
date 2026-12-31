import { useQuery } from '@tanstack/react-query'
import { BookOpen, LogIn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonLimpiarFiltros } from '@/components/ui/BotonLimpiarFiltros'
import { BotonTema } from '@/components/ui/BotonTema'
import { Casilla } from '@/components/ui/Casilla'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Insignia } from '@/components/ui/Insignia'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { obtenerCatalogoPublico, type LibroPublico } from './api'

// Para alumnos y profesores, sin cuenta: qué libros hay y cuáles están disponibles.
export function CatalogoPublicoPage() {
  const catalogo = useQuery({
    queryKey: ['catalogo-publico'],
    queryFn: obtenerCatalogoPublico,
  })
  return (
    <div className="bg-papel text-tinta min-h-dvh">
      <header className="bg-lomo-verde">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3 text-white">
            <BookOpen aria-hidden size={36} />
            <h1 className="text-2xl font-bold sm:text-3xl">Libros de la biblioteca</h1>
          </div>
          <BotonTema />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {catalogo.isLoading && <IndicadorCarga mensaje="Cargando los libros…" />}
        {catalogo.data === undefined && (catalogo.isError || catalogo.isPaused) && (
          <Alert>
            No se pudieron cargar los libros. Revisa tu conexión a internet y recarga la
            página.
          </Alert>
        )}
        {catalogo.data === null && (
          <SinResultados titulo="La consulta no está disponible">
            Pregunta por los libros en la biblioteca.
          </SinResultados>
        )}
        {catalogo.data?.length === 0 && (
          <SinResultados icono={BookOpen} titulo="Todavía no hay libros registrados">
            Pronto podrás buscarlos aquí. Mientras tanto, pregunta en la biblioteca.
          </SinResultados>
        )}
        {Boolean(catalogo.data?.length) && <ListaLibros libros={catalogo.data ?? []} />}
        <BotonEnlace icono={LogIn} to="/login">
          Soy de la biblioteca: iniciar sesión
        </BotonEnlace>
      </main>
    </div>
  )
}

function ListaLibros({ libros }: { libros: LibroPublico[] }) {
  const [buscar, setBuscar] = useState('')
  const [categoria, setCategoria] = useState('')
  const [soloDisponibles, setSoloDisponibles] = useState(false)
  const categorias = [...new Set(libros.flatMap((libro) => libro.categoria ?? []))].sort()
  const encontrados = useMemo(
    () =>
      libros.filter(
        (libro) =>
          coincide(`${libro.titulo} ${libro.autores.join(' ')}`, buscar) &&
          (!categoria || libro.categoria === categoria) &&
          (!soloDisponibles || libro.disponibles > 0),
      ),
    [libros, buscar, categoria, soloDisponibles],
  )
  const { visibles, pagina, paginas, setPagina } = usePaginas(encontrados)

  return (
    <>
      <Tarjeta aria-label="Buscar libros">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Título o autor"
            type="search"
            value={buscar}
            onChange={(evento) => setBuscar(evento.target.value)}
          />
          <Select
            label="Área"
            value={categoria}
            onChange={(evento) => setCategoria(evento.target.value)}
          >
            <option value="">Todas las áreas</option>
            {categorias.map((nombre) => (
              <option key={nombre}>{nombre}</option>
            ))}
          </Select>
        </div>
        <Casilla
          checked={soloDisponibles}
          onChange={(evento) => setSoloDisponibles(evento.target.checked)}
        >
          Mostrar solo los que se pueden pedir ahora
        </Casilla>
        <BotonLimpiarFiltros
          onClick={() => {
            setBuscar('')
            setCategoria('')
            setSoloDisponibles(false)
          }}
        />
      </Tarjeta>
      <p className="text-tinta-suave" aria-live="polite">
        {encontrados.length}{' '}
        {encontrados.length === 1 ? 'libro encontrado' : 'libros encontrados'}.
      </p>
      {encontrados.length === 0 && (
        <SinResultados titulo="No hay libros con esos datos">
          Prueba con otra palabra del título o del autor.
        </SinResultados>
      )}
      <ul className="grid gap-4 md:grid-cols-2" aria-label="Libros">
        {visibles.map((libro) => (
          <li key={libro.id}>
            <Tarjeta className="h-full space-y-2">
              <h2 className="text-xl font-bold">{libro.titulo}</h2>
              {libro.autores.length > 0 && <p>{libro.autores.join(', ')}</p>}
              <p className="text-tinta-suave">
                {[libro.tipo, libro.categoria, libro.editorial, libro.anio]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <Insignia tono={libro.disponibles ? 'exito' : 'aviso'}>
                {libro.disponibles
                  ? `Disponible: ${libro.disponibles} de ${libro.copias}`
                  : 'Prestado: pide que te lo reserven'}
              </Insignia>
            </Tarjeta>
          </li>
        ))}
      </ul>
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        onCambiar={setPagina}
        etiqueta="Páginas de libros"
      />
    </>
  )
}
