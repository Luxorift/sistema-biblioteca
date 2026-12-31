import {
  Barcode,
  BookCopy,
  BookPlus,
  BookmarkPlus,
  FileSpreadsheet,
  Pencil,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { BotonLimpiarFiltros } from '@/components/ui/BotonLimpiarFiltros'
import { Button } from '@/components/ui/Button'
import { DatoSecundario } from '@/components/ui/DatoSecundario'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { BotonEscanear, useAtenderIsbn } from '@/features/lector'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { EditarMaterialDialog } from './components/EditarMaterialDialog'
import type { MaterialEncontrado } from './types'
import { useBuscarMateriales } from './useBuscarMateriales'

export function BuscarMaterialPage() {
  const consulta = useBuscarMateriales()
  const [titulo, setTitulo] = useState('')
  const [autor, setAutor] = useState('')
  const [editorial, setEditorial] = useState('')
  const [anio, setAnio] = useState('')
  const [isbn, setIsbn] = useState('')
  const [tipo, setTipo] = useState('')
  const [categoria, setCategoria] = useState('')
  const [disponibilidad, setDisponibilidad] = useState('')
  const [materialEditar, setMaterialEditar] = useState<MaterialEncontrado | null>(null)
  const [exitoEdicion, setExitoEdicion] = useState<string | null>(null)
  const materiales = useMemo(() => consulta.data ?? [], [consulta.data])
  const filtrados = useMemo(
    () =>
      materiales.filter((material) => {
        const disponibles = material.copias.some((copia) => copia.estado === 'disponible')
        return (
          coincide(material.titulo, titulo) &&
          (!autor || material.autores.some((nombre) => coincide(nombre, autor))) &&
          coincide(material.editorial ?? '', editorial) &&
          coincide(String(material.anio ?? ''), anio) &&
          (material.isbn ?? '').includes(isbn.replace(/\D/g, '')) &&
          (!tipo || material.tipo === tipo) &&
          (!categoria || material.categoria === categoria) &&
          (!disponibilidad ||
            (disponibilidad === 'disponible' ? disponibles : !disponibles))
        )
      }),
    [materiales, titulo, autor, editorial, anio, isbn, tipo, categoria, disponibilidad],
  )
  const { visibles, pagina, paginas, setPagina } = usePaginas(filtrados)
  const opciones = (campo: (material: MaterialEncontrado) => string | null) =>
    [
      ...new Set(
        materiales.map(campo).filter((valor): valor is string => Boolean(valor)),
      ),
    ].sort()
  const limpiar = () => {
    setTitulo('')
    setAutor('')
    setEditorial('')
    setAnio('')
    setIsbn('')
    setTipo('')
    setCategoria('')
    setDisponibilidad('')
  }
  useAtenderIsbn((leido) => {
    limpiar()
    setIsbn(leido)
  })
  return (
    <div className="space-y-6">
      {consulta.isLoading && (
        <IndicadorCarga
          mensaje="Cargando catálogo de libros…"
          subtexto="Estamos obteniendo los títulos, autores y copias del inventario escolar."
        />
      )}
      {consulta.isError && (
        <Alert>
          No se pudo cargar el inventario. Intenta recargar la página. Si continúa, avisa
          al administrador.
        </Alert>
      )}
      {exitoEdicion && <Alert variante="exito">{exitoEdicion}</Alert>}
      {consulta.isSuccess && (
        <>
          <Tarjeta>
            <h2 className="text-2xl font-bold">Filtros</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <TextField
                label="Título"
                value={titulo}
                onChange={(evento) => setTitulo(evento.target.value)}
              />
              <TextField
                label="Autor"
                value={autor}
                onChange={(evento) => setAutor(evento.target.value)}
              />
              <TextField
                label="Editorial"
                value={editorial}
                onChange={(evento) => setEditorial(evento.target.value)}
              />
              <TextField
                label="Año"
                inputMode="numeric"
                value={anio}
                onChange={(evento) => setAnio(evento.target.value)}
              />
              <TextField
                label="ISBN"
                inputMode="numeric"
                value={isbn}
                onChange={(evento) => setIsbn(evento.target.value)}
              />
              <Select
                label="Tipo"
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value)}
              >
                <option value="">Todos los tipos</option>
                {opciones((material) => material.tipo).map((opcion) => (
                  <option key={opcion}>{opcion}</option>
                ))}
              </Select>
              <Select
                label="Área o categoría"
                value={categoria}
                onChange={(evento) => setCategoria(evento.target.value)}
              >
                <option value="">Todas las áreas</option>
                {opciones((material) => material.categoria).map((opcion) => (
                  <option key={opcion}>{opcion}</option>
                ))}
              </Select>
              <Select
                label="Disponibilidad"
                value={disponibilidad}
                onChange={(evento) => setDisponibilidad(evento.target.value)}
              >
                <option value="">Todas</option>
                <option value="disponible">Con copias disponibles</option>
                <option value="sin-disponibles">Sin copias disponibles</option>
              </Select>
            </div>
            <div className="flex flex-wrap gap-3">
              <BotonEscanear texto="Escanear libro" />
              <BotonLimpiarFiltros onClick={limpiar} />
            </div>
          </Tarjeta>
          <p className="text-tinta-suave" aria-live="polite">
            {filtrados.length}{' '}
            {filtrados.length === 1 ? 'material encontrado' : 'materiales encontrados'}.
          </p>
          {filtrados.length === 0 ? (
            consulta.data.length ? (
              <SinResultados titulo="No hay resultados con esos filtros">
                Prueba quitando un filtro o busca otro dato.
              </SinResultados>
            ) : (
              <SinResultados icono={BookPlus} titulo="Todavía no hay libros registrados">
                <p>Registra el primero o carga tu inventario desde Excel.</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <BotonEnlace
                    variante="primario"
                    icono={BookPlus}
                    to="/materiales?tab=agregar"
                  >
                    Registrar un libro
                  </BotonEnlace>
                  <BotonEnlace icono={FileSpreadsheet} to="/datos">
                    Cargar desde Excel
                  </BotonEnlace>
                </div>
              </SinResultados>
            )
          ) : (
            <Tabla
              columnas={['Título', 'Autor', 'Editorial', 'Disponibles', 'Acciones']}
              anchoMinimo="min-w-[960px]"
              accionesFijas
            >
              <tbody>
                {visibles.map((material) => {
                  const disponibles = material.copias.filter(
                    (copia) => copia.estado === 'disponible',
                  ).length
                  return (
                    <tr key={material.id}>
                      <td className="font-bold">
                        {material.titulo}
                        <DatoSecundario>
                          {[material.tipo, material.categoria]
                            .filter(Boolean)
                            .join(' · ')}
                        </DatoSecundario>
                      </td>
                      <td>{material.autores.join(', ') || '—'}</td>
                      <td>
                        {material.editorial ?? '—'}
                        <DatoSecundario>{material.anio}</DatoSecundario>
                      </td>
                      <td>
                        {disponibles} de {material.copias.length}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            icono={Pencil}
                            variante="secundario"
                            onClick={() => {
                              setExitoEdicion(null)
                              setMaterialEditar(material)
                            }}
                          >
                            Editar
                          </Button>
                          <BotonEnlace
                            icono={Barcode}
                            to={`/etiquetas?materialId=${material.id}`}
                          >
                            Etiquetas
                          </BotonEnlace>
                          <BotonEnlace
                            icono={BookCopy}
                            to={`/ejemplares?materialId=${material.id}`}
                          >
                            Copias
                          </BotonEnlace>
                          {material.copias.length > 0 && disponibles === 0 && (
                            <BotonEnlace
                              icono={BookmarkPlus}
                              to={`/reservas?materialId=${material.id}`}
                            >
                              Reservar
                            </BotonEnlace>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Tabla>
          )}
          <Paginacion
            pagina={pagina}
            paginas={paginas}
            onCambiar={setPagina}
            etiqueta="Páginas de materiales"
          />
        </>
      )}
      <EditarMaterialDialog
        key={materialEditar ? String(materialEditar.id) : 'cerrado'}
        material={materialEditar}
        abierto={Boolean(materialEditar)}
        onCerrar={() => setMaterialEditar(null)}
        onGuardado={() =>
          setExitoEdicion('Los datos del material se guardaron correctamente.')
        }
        onEliminado={() => setExitoEdicion('El material y sus copias se eliminaron.')}
      />
    </div>
  )
}
