import {
  Barcode,
  BookmarkCheck,
  ChartColumn,
  ChartPie,
  ClipboardCheck,
  BookOpen,
  BookUp,
  FolderKanban,
  FileSpreadsheet,
  SlidersHorizontal,
  UserCog,
  UsersRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

/** Bloques del inicio, del uso diario a lo que se toca de vez en cuando. */
export type GrupoSeccion = 'diario' | 'biblioteca' | 'administracion'

export interface Seccion {
  id: string
  titulo: string
  /** Nombre breve para el menú. Solo lo llevan las secciones de uso diario. */
  enMenu?: string
  descripcion: string
  ruta: string
  icono: LucideIcon
  /** Clase de color de fondo (token "lomo" definido en styles/index.css). */
  color: string
  grupo: GrupoSeccion
  /** Otras pantallas que pertenecen a esta sección. */
  tambien?: string[]
  /** Si es true, solo los usuarios con rol 'admin' ven esta acción. */
  soloAdmin?: boolean
}

// Todas las secciones del sistema: de aquí salen el inicio, el menú y los títulos.
export const secciones: Seccion[] = [
  {
    id: 'prestamos',
    titulo: 'Préstamos y devoluciones',
    enMenu: 'Préstamos',
    descripcion: 'Mostrador de atención: presta, recibe libros y revisa morosos.',
    ruta: '/prestamos',
    icono: BookUp,
    color: 'bg-lomo-azul',
    grupo: 'diario',
  },
  {
    id: 'materiales',
    titulo: 'Materiales y libros',
    enMenu: 'Libros',
    descripcion: 'Busca libros en el inventario o registra obras nuevas.',
    ruta: '/materiales',
    icono: BookOpen,
    color: 'bg-lomo-verde',
    grupo: 'diario',
  },
  {
    id: 'reservas',
    titulo: 'Reservas',
    enMenu: 'Reservas',
    descripcion: 'Apunta quién espera un libro y avísale cuando vuelva.',
    ruta: '/reservas',
    icono: BookmarkCheck,
    color: 'bg-lomo-vino',
    grupo: 'diario',
  },
  {
    id: 'personas',
    titulo: 'Personas',
    enMenu: 'Personas',
    descripcion: 'Registra a docentes, alumnos y personal escolar.',
    ruta: '/personas',
    icono: UsersRound,
    color: 'bg-lomo-morado',
    grupo: 'diario',
    tambien: ['/credenciales', '/pasar-de-grado', '/constancia'],
  },
  {
    id: 'panel',
    titulo: 'Gráficos de la biblioteca',
    enMenu: 'Gráficos',
    descripcion: 'Mira cuánto se presta, qué se lee, quién debe y qué conviene hacer.',
    ruta: '/panel',
    icono: ChartPie,
    color: 'bg-lomo-azul',
    grupo: 'biblioteca',
  },
  {
    id: 'reportes',
    titulo: 'Morosos y reportes',
    enMenu: 'Morosos',
    descripcion: 'Imprime quién debe libros y mira cuáles se prestan más.',
    ruta: '/reportes',
    icono: ChartColumn,
    color: 'bg-lomo-ocre',
    grupo: 'biblioteca',
  },
  {
    id: 'ejemplares',
    titulo: 'Mantenimiento de copias',
    descripcion: 'Control de ejemplares físicos, bajas y reparaciones.',
    ruta: '/ejemplares',
    icono: Wrench,
    color: 'bg-lomo-ocre',
    grupo: 'biblioteca',
  },
  {
    id: 'etiquetas',
    titulo: 'Etiquetas',
    descripcion: 'Imprime códigos de barra y QR para libros.',
    ruta: '/etiquetas',
    icono: Barcode,
    color: 'bg-lomo-azul',
    grupo: 'biblioteca',
  },
  {
    id: 'inventario',
    titulo: 'Inventario',
    descripcion: 'Escanea los estantes y descubre qué falta o está mal puesto.',
    ruta: '/inventario',
    icono: ClipboardCheck,
    color: 'bg-lomo-verde',
    grupo: 'biblioteca',
  },
  {
    id: 'catalogos',
    titulo: 'Catálogos del sistema',
    descripcion: 'Administra tipos de material, categorías, editoriales y estantes.',
    ruta: '/catalogos',
    icono: FolderKanban,
    color: 'bg-lomo-vino',
    grupo: 'biblioteca',
  },
  {
    id: 'excel',
    titulo: 'Importar y exportar Excel',
    descripcion: 'Revisa inventarios de Excel y descarga los datos de la biblioteca.',
    ruta: '/datos',
    icono: FileSpreadsheet,
    color: 'bg-lomo-verde',
    grupo: 'biblioteca',
  },
  {
    id: 'reglas',
    titulo: 'Reglas y consulta para alumnos',
    descripcion: 'Fija límites de préstamo y deja buscar libros sin cuenta.',
    ruta: '/reglas',
    icono: SlidersHorizontal,
    color: 'bg-lomo-vino',
    soloAdmin: true,
    grupo: 'administracion',
  },
  {
    id: 'usuarios',
    titulo: 'Usuarios y accesos',
    descripcion: 'Administra cuentas y permisos de administradores y bibliotecarios.',
    ruta: '/usuarios',
    icono: UserCog,
    color: 'bg-lomo-morado',
    soloAdmin: true,
    grupo: 'administracion',
  },
]

export function seccionDeRuta(ruta: string): Seccion | undefined {
  return secciones.find(
    (seccion) => seccion.ruta === ruta || seccion.tambien?.includes(ruta),
  )
}
