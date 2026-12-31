# Biblioteca: frontend

Aplicación web para gestionar el inventario y los préstamos de una biblioteca.
Frontend en React; la base de datos, el login y los permisos están en Supabase.

**Tecnologías:** React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · TanStack Query ·
React Hook Form + Zod · Supabase.

## 1. Puesta en marcha

Requisitos: Node.js 22.18 o superior (recomendado 24 LTS) y VS Code.

```bash
npm install
cp .env.example .env.local     # en Windows: copy .env.example .env.local
# Abre .env.local y pega la URL y la clave pública (anon/publishable) de tu proyecto Supabase
npm run dev
```

Al abrir la carpeta en VS Code acepta instalar las extensiones recomendadas
(ESLint, Prettier, Tailwind CSS IntelliSense). Con ellas el código se formatea solo al guardar.

## 2. Base de datos

1. En Supabase abre **SQL Editor** y ejecuta `supabase/migrations/20261007000000_esquema_inicial.sql`.
2. Ejecuta después `supabase/migrations/20261031000000_consistencia_biblioteca.sql`.
3. Ejecuta `supabase/migrations/20261031010000_ubicaciones_copias.sql` para exigir y asignar ubicaciones al crear copias.
4. Ejecuta `supabase/migrations/20261031020000_importacion_exportacion_excel.sql` para habilitar el intercambio de datos.
5. Ejecuta `supabase/migrations/20261230000000_mejoras_bibliotecario.sql` para habilitar las reglas de préstamo,
   la renovación, la anulación y las listas de personas.
6. Ejecuta `supabase/migrations/20261231000000_ampliaciones.sql` para habilitar grado y sección, ISBN, reservas,
   inventario y la consulta pública.
7. Ejecuta `supabase/migrations/20261231010000_arreglos_testeo.sql` para encontrar personas por nombre y
   apellido en cualquier orden y contar bien a quienes deben al pasar de grado. **Las dos últimas van
   siempre al final:** si repites una migración anterior, vuelve a ejecutar la 6 y la 7 después, porque
   redefinen algunas de sus funciones.
8. Ejecuta `supabase/migrations/20261231020000_permiso_registrar_usuarios.sql` para que la pantalla Usuarios
   pueda registrar cuentas.
9. Crea tu usuario en **Authentication > Users** y copia su UUID.
10. Dale un perfil (sin perfil activo, la seguridad de la base bloquea todo):

```sql
insert into public.perfiles (id, nombre, rol)
values ('UUID-DEL-USUARIO', 'Tu nombre', 'admin');   -- o 'bibliotecario'
```

11. Despliega las funciones que administran cuentas:

```bash
supabase functions deploy crear-usuario
supabase functions deploy cambiar-contrasena
```

12. En **Authentication > URL Configuration** pon la dirección de la web en **Site URL** y agrega
    `https://TU-DOMINIO/nueva-contrasena` en **Redirect URLs**. Sin esto, el enlace para recuperar
    la contraseña no abre la pantalla correcta.

## 3. Estructura

```
src/
├─ app/            Arranque: App, providers, router y página 404
├─ components/
│  ├─ ui/          Piezas genéricas: Button, TextField, PasswordField, Alert
│  ├─ graficos/    Columnas, líneas, barras y mapa de calor, sin librerías
│  ├─ layout/      Marco de las pantallas internas (AppShell) y menú principal
│  └─ feedback/    Pantallas de estado: cargando, "próximamente"
├─ features/       Una carpeta por funcionalidad del negocio
│  ├─ auth/        Login, sesión, perfil y rol
│  ├─ home/        Inicio con un botón por tarea
│  ├─ panel/       Gráficos: situación de hoy, préstamos, libros y morosos
│  ├─ reportes/    Lista de morosos y materiales más prestados
│  └─ …            Materiales, personas, préstamos, etiquetas, Excel y demás
├─ lib/            Configuración y utilidades: supabase.ts, env.ts, secciones.ts
└─ styles/         Tokens de diseño (colores, fuente) y estilos base
supabase/migrations/   SQL de la base de datos, versionado
supabase/functions/    Funciones para crear usuarios y ponerles contraseña
.github/workflows/     Pruebas que GitHub ejecuta en cada cambio
```

Dentro de cada feature:

| Archivo       | Para qué sirve                                                                   |
| ------------- | -------------------------------------------------------------------------------- |
| `api.ts`      | Las llamadas a Supabase de esa feature. Es el único lugar donde se toca la base. |
| `types.ts`    | Tipos de TypeScript del dominio.                                                 |
| `use*.ts`     | Hooks: lógica reutilizable (consultas, estado).                                  |
| `*Page.tsx`   | Una pantalla completa. Solo arma componentes y hooks.                            |
| `components/` | Piezas que solo usa esa feature.                                                 |
| `index.ts`    | Lo único que las otras partes pueden importar de la feature.                     |

## 4. Reglas para mantenerlo ordenado

1. **Solo `api.ts` habla con Supabase.** Los componentes y páginas nunca llaman a `supabase` directo.
   Las listas que pueden crecer se leen con `traerTodo` (`src/lib/traerTodo.ts`): Supabase entrega
   como máximo 1.000 filas por consulta y no avisa cuando recorta.
2. **Una feature importa de otra solo por su `index.ts`**, nunca por sus archivos internos.
3. **`components/ui`, `components/graficos`, `components/feedback` y `lib` no conocen el negocio:** no importan de `features/`.
4. **Un componente por archivo**, con nombre igual al del archivo.
5. **Colores y fuente salen de `styles/index.css`.** No se escriben colores sueltos (`#123456`) en los componentes.
6. **Los textos de error hablan claro:** qué pasó y qué hacer, sin códigos técnicos.
7. **Nombres:** lo del negocio en español (`material`, `ejemplar`, `prestamo`), lo técnico en inglés (`Provider`, `Page`).

## 5. Cómo agregar una funcionalidad (ejemplo: materiales)

1. Crear `src/features/materiales/` con `types.ts` y `api.ts` (funciones como `buscarMateriales`
   o `registrarMaterial`, que llama a `supabase.rpc('registrar_material', …)`).
2. Crear hooks con TanStack Query (`useMateriales.ts`) que usen esas funciones.
3. Crear `BuscarMaterialPage.tsx` y sus componentes.
4. Exportar la página en `index.ts` y agregar su ruta en `app/router.tsx`.
5. Usar las piezas de `components/ui` (`EncabezadoPagina`, `Pestanas`, `Tarjeta`, `Tabla`,
   `Insignia`, `SinResultados`…) en lugar de repetir clases, para mantener el mismo diseño.
6. Agregar la sección a `lib/secciones.ts` con su icono, color y grupo: de ahí salen el inicio,
   el menú (si tiene `enMenu`) y el icono del título de la pantalla.

## 6. Accesibilidad (criterios del proyecto)

- Texto base de 18 px y fuente Atkinson Hyperlegible (diseñada para lectura fácil); los títulos van en Literata.
- Contraste alto, botones de al menos 48 px, foco de teclado siempre visible.
- Toda función se ve como botón: `Button` si actúa y `BotonEnlace` si lleva a otra pantalla. No hay
  enlaces subrayados sueltos. Cada botón lleva texto, no solo ícono; el ícono se pasa en `icono` y
  es decorativo (`aria-hidden`).
- El borde de los campos usa `borde-campo`, con contraste mayor a 3:1.
- Los errores se anuncian a lectores de pantalla (`role="alert"`) y no dependen solo del color.
- Se respeta `prefers-reduced-motion`.

## 7. Comandos

| Comando             | Qué hace                                                  |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo                                    |
| `npm run build`     | Revisa tipos y genera la versión de producción en `dist/` |
| `npm run lint`      | Busca errores y malas prácticas                           |
| `npm run format`    | Da formato a todo el código                               |
| `npm run typecheck` | Solo revisa tipos                                         |
| `npm test`          | Todas las pruebas: base de datos, funciones y pantallas   |

Tipos de la base (opcional, cuando quieras autocompletado de tablas):
`npx supabase gen types typescript --project-id TU_ID > src/types/database.types.ts`
y luego pasar `Database` a `createClient<Database>(…)` en `src/lib/supabase.ts`.

## 8. Publicar (GitHub + Vercel)

1. `git init`, primer commit y subir a un repositorio nuevo de GitHub.
2. En Vercel: **Add New > Project**, importar el repositorio (preset **Vite**).
3. En **Environment Variables** agregar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. `vercel.json` ya incluye la regla que evita el error 404 al recargar rutas como `/prestar`.

Flujo de ramas: `main` es producción; `dev` integra los cambios. Antes de empezar,
actualiza las referencias remotas y comprueba que `dev` incluye `main`. Crea cada
rama desde `dev`: `feature/nombre-en-espanol` para funcionalidades y
`fix/nombre-en-espanol` para correcciones. Los commits usan `feat:` o `fix:` con
mensajes en español. Sube la rama y solicita revisión hacia `dev`; los merges siguen la autorización del responsable del repositorio. Vercel genera un enlace de prueba por rama.

GitHub Actions (`.github/workflows/pruebas.yml`) ejecuta lint, pruebas y build en cada
subida a `dev` o `main` y en cada pull request. No necesita claves reales.

**Nunca** subas `.env.local` ni la clave `service_role` / secret de Supabase.

## 9. Estado actual

Implementado: sesión y roles, búsqueda/registro/edición de materiales, ejemplares,
personas, préstamos, devoluciones, reservas, historial, inventario por escaneo,
catálogos, etiquetas con códigos de barras/QR, intercambio con Excel, reportes,
constancias, reglas de préstamo, consulta pública, contraseñas y administración de
usuarios. Se puede instalar y permite consultar sin internet. Las pantallas se cargan por ruta.

La edición de materiales se realiza con una RPC transaccional. PostgreSQL valida
los estados de ejemplares, protege el historial e impide prestar a personas
inactivas o desactivarlas con préstamos abiertos. Primero se registra la devolución
y después se cambia el estado físico del ejemplar si necesita reparación, baja o
registro de pérdida. Todas las fechas del negocio usan `America/Lima`.

La búsqueda de personas se ejecuta en servidor y muestra páginas de 25 registros.
Los cambios de inventario y circulación invalidan las consultas relacionadas.

## 10. Actualizar una base existente

1. En el SQL Editor de Supabase ejecuta **solo**
   `supabase/migrations/20261031000000_consistencia_biblioteca.sql` si ya aplicaste el
   esquema inicial. No vuelvas a ejecutar el inicial sobre tablas existentes.
2. La migración conserva los datos. Reconcilia los estados de ejemplares con los
   préstamos abiertos. Si hay varios préstamos abiertos para un ejemplar, falla y
   revierte la migración; primero hay que corregir esos registros.
3. Ejecuta después, en orden, las migraciones más nuevas que falten. La última es
   `20261231020000_permiso_registrar_usuarios.sql`; no borra ni cambia registros.
4. Vuelve a desplegar `crear-usuario` y `cambiar-contrasena` (sección 2, paso 11).
5. Publica el frontend actualizado después de aplicar la migración. Sus pantallas
   de edición, devolución y personas requieren las nuevas RPC.
6. Comprueba con una cuenta de prueba: editar material, prestar, devolver y buscar
   una persona. No se requieren cambios en las variables públicas del frontend.

El export de tablas del panel de Supabase sirve como referencia; no reemplaza las
migraciones porque no incluye todas las funciones, políticas ni triggers.

## 11. Verificación local

Requisitos para las pruebas: Node.js 22.18+ (recomendado Node.js 24 LTS).
Ejecuta `npm test`, `npm run lint` y `npm run build`.

Las pruebas SQL ejecutan las seis migraciones completas en PostgreSQL embebido
(PGlite), incluidas las extensiones `unaccent` y `pg_trgm`. Simulan el esquema
mínimo de Auth y el rol `authenticated`; comprueban RLS, rollback, estados,
préstamos, devoluciones y búsqueda paginada sin acceder al Supabase remoto.
Las pruebas de Edge Function ejecutan el handler con clientes simulados, verifican
la compensación ante errores y preservación de contraseñas. No sustituyen una
prueba de despliegue contra Supabase ni simulan sesiones concurrentes.

## 12. Credenciales de biblioteca para personas

La migración `20261031000000_consistencia_biblioteca.sql` incluye `personas.codigo`:
un código único, obligatorio y generado automáticamente como `PER-000001`, para
alumnos, docentes y cualquier otro tipo de persona. También se asigna a las personas
existentes. No contiene el DNI ni cambia al editar nombres, tipo o estado; el
identificador de la persona queda protegido. Los IDs de más de seis dígitos se
conservan completos. Para imprimir un código de barras, codifica exactamente este
valor como CODE128 y muestra el mismo texto debajo para poder digitarlo.

Si ya ejecutaste la versión anterior de esta migración en el SQL Editor, puedes
volver a ejecutar el archivo actualizado: las nuevas columnas, índices y funciones
se crean sin duplicar las credenciales. No borres personas para reimprimirlas: usa
su código existente.

La RPC `consultar_credencial(p_codigo text)` acepta el código digitado o escaneado,
normaliza mayúsculas y espacios/saltos de línea en los extremos, y busca una
coincidencia exacta. Devuelve `null` si no existe; exige personal autenticado con
perfil activo. No acepta un código de libro ni el DNI como sustituto de la credencial.

Ejemplo de integración desde una API del frontend:

```ts
const { data, error } = await supabase.rpc('consultar_credencial', {
  p_codigo: 'PER-000001',
})
```

La respuesta contiene:

- `persona`: ID, código, nombres, apellidos, DNI, tipo y estado activo.
- `resumen`: `prestamos_pendientes`, `prestamos_atrasados` y `max_dias_atraso`.
- `prestamos_pendientes`: ID del préstamo, ID y código del ejemplar, material,
  título, fechas, `esta_atrasado` y `dias_atraso`.

Un préstamo vence al terminar su fecha límite en Perú; los préstamos sin fecha
límite no se consideran atrasados. Los devueltos se excluyen de los pendientes.
Las personas inactivas se reconocen para informar al bibliotecario, pero la base
sigue impidiendo registrarles nuevos préstamos. La consulta no modifica datos:
para devolver un libro, se confirma el préstamo elegido y se usa la RPC existente
`devolver_prestamo(p_prestamo_id, p_fecha)`.

`buscar_personas` también devuelve el código y permite buscarlo.

### Usar las credenciales

- En **Personas**, usa **Ver credencial** para una persona o **Imprimir credenciales
  de biblioteca** para seleccionar varias. La selección se conserva entre páginas.
- En `/credenciales`, revisa la vista previa e imprime al 100 % de escala. El código
  CODE128 tiene fondo blanco y el mismo texto debajo, también en modo oscuro.
- En cualquier pantalla se puede escanear la credencial (ver «Escanear libros y
  credenciales»).
- La consulta muestra pendientes y atrasos. **Prestar a esta persona** selecciona
  al titular en el formulario; los libros y la confirmación se eligen después.
- **Devolver BIB-…** filtra el préstamo elegido en la pantalla existente de
  devolución. El bibliotecario debe confirmar antes de registrar la devolución.

Las pruebas de interfaz (`npm run test:ui`) cubren estos recorridos con respuestas
controladas, incluido el SVG del código de barras, la selección entre páginas y
las confirmaciones. `npm run test:datos` ejecuta las pruebas SQL y de Edge Function.
`npm test` ejecuta ambas suites.

### Escanear libros y credenciales

Todo pasa por `src/features/lector`. `identificarCodigo` reconoce si es un libro
(`BIB-000001`) o una persona (`PER-000001`), aunque el lector cambie el guion por otro
signo. El código puede llegar de tres formas y se atiende igual:

- **Cámara:** el botón **Escanear** está en todas las pantallas. Usa la cámara trasera del
  celular o la del equipo; en **Cámara** se elige otra y el navegador la recuerda. Lee
  Code 128 y QR con `zxing-wasm`, servido desde la propia web. Las imágenes no salen del
  equipo. El navegador solo permite la cámara con `https` o en `localhost`.
- **Lector USB o Bluetooth** en modo teclado: funciona sin configurar nada y sin poner el
  cursor en un campo. Se distingue de una persona por la velocidad, con o sin Enter final,
  y no modifica el campo que se estuviera llenando.
- **A mano**, en **Código de libro, credencial o DNI**. Se pueden omitir los ceros (`BIB-2`) y
  buscar a una persona por su DNI. Lo que lee la cámara o el lector sí debe venir completo.

Según la pantalla (`useAtenderEscaneo`): en **Prestar** elige el libro, sus copias y la
persona; en **Devolver** abre la confirmación del préstamo; en **Copias**, **Etiquetas** y
**Credenciales** filtra la lista. En las demás muestra la ficha: disponibilidad, ubicación
y quién tiene el libro, o los préstamos de la persona. Escanear nunca registra nada: el
préstamo y la devolución siempre se confirman.

## 13. Ubicación de las copias

Al registrar un material o aumentar sus copias desde **Editar material**, indica la
ubicación de las copias nuevas. Puedes aplicar una ubicación a todas o desplegar
**Asignar una ubicación distinta por copia**. Si creas una ubicación desde el
formulario, se aplica al lote; después puedes cambiar cada copia por separado.

La ubicación es obligatoria para las copias nuevas. La RPC
`agregar_ejemplares_distribuidos(p_material_id, p_ubicaciones)` recibe una ubicación
por copia y guarda el lote en una sola operación. La edición usa
`actualizar_material_con_ubicaciones`, que reutiliza la edición transaccional
existente y revierte también las copias nuevas si falla cualquier cambio.

La migración `20261031010000_ubicaciones_copias.sql` se aplica después de las dos
anteriores. No asigna ubicaciones supuestas a las copias antiguas: para corregirlas,
abre **Mantenimiento de copias**, elige la copia e indica su ubicación real. Las
copias ya ubicadas pueden cambiar de estante o nivel; su ubicación no puede borrarse.
En el mostrador, una copia antigua sin ubicación aparece como **Ubicación pendiente
de asignar**. Sigue siendo posible registrar sus préstamos y devoluciones mientras
se completa el inventario.

## 14. Navegación guiada para el bibliotecario

El menú con las secciones de cada día está siempre a la vista: arriba en la computadora y
abajo en el celular. El inicio avisa en **Por atender** de los libros atrasados y las reservas
listas para entregar.

El mostrador muestra cuatro pasos: **Material**, **Persona**, **Copias** y
**Fechas y revisión**. Al elegir un material, una persona o completar la cantidad
de copias, el foco y la pantalla avanzan al siguiente paso pendiente. Una persona
elegida desde su credencial permite omitir su búsqueda. Se puede volver a un paso
desde la guía sin perder las selecciones.

El desplazamiento ocurre tras acciones explícitas, no al escribir filtros ni al
refrescar datos en segundo plano. Respeta `prefers-reduced-motion`. El foco pasa al
bloque de destino, sin dibujarle un marco: solo lo llevan los controles que se pulsan.

Al agregar copias a un material existente se muestran solo la cantidad, sus
ubicaciones y la confirmación, separados del registro de una ficha nueva. Después
de registrar una persona se ofrece imprimir su credencial. La impresión incluye
un botón **Ver vista previa** para revisar las tarjetas antes de imprimirlas.

Las confirmaciones de préstamos y devoluciones se mantienen. Al terminar, se
muestra el resultado y se puede iniciar otra operación desde el paso apropiado.

## 15. Importar y exportar Excel

En Inicio o Materiales, abre **Importar y exportar Excel** (`/datos`). Requiere un
perfil activo de administrador o bibliotecario. En bases existentes, aplica primero
la migración `20261031020000_importacion_exportacion_excel.sql`, después de las
anteriores; conserva los datos existentes.

### Importación revisada

1. Selecciona un `.xlsx` (hasta 10 MB y 5.000 filas). El sistema detecta las
   cabeceras aunque estén desplazadas. Revisa las columnas, las hojas incluidas,
   el tipo de material y la categoría propuesta para cada hoja.
2. Revisa los nombres parecidos de autores, editoriales, tipos, categorías y
   ubicaciones. Puedes escoger un nombre, escribir otro o mantener separados los
   nombres distintos. Las decisiones se recuerdan para futuras importaciones.
3. Corrige las filas pendientes, especialmente cantidades, años ambiguos y
   ubicaciones. Cada copia requiere estante y nivel. Puedes omitir una fila.
4. Revisa las coincidencias: confirma si las filas repetidas representan cantidades
   adicionales y si deseas añadir copias a materiales existentes. No se reemplazan
   sus metadatos. Confirma el resumen para guardar.

La importación completa se guarda en una transacción: un error revierte también
las fichas, catálogos y copias nuevas. Se registra la hoja, fila y valores originales
para poder rastrear cada lote. El hash del archivo evita importarlo dos veces,
incluso si cambia su nombre. Si omites hojas o filas y confirmas, ese archivo queda
marcado como importado: prepara un archivo nuevo con los registros restantes.

No se ejecutan fórmulas del archivo; solo se lee su resultado guardado. La librería
Excel se carga cuando se necesita leer o exportar, sin aumentar la carga inicial.

### Exportación

**Exportar biblioteca a Excel** descarga un archivo con materiales, ejemplares y
ubicaciones, todas las personas y alumnos, préstamos y devoluciones, catálogos,
equivalencias e historial de importaciones. Incluye registros inactivos y todas las
filas, sin el límite de las tablas paginadas. Un administrador puede incluir además
los perfiles y roles del personal; nunca se exportan contraseñas ni claves.

Los DNI y códigos se mantienen como texto para conservar ceros iniciales. Las
fechas se muestran en horario de Lima. Las hojas tienen cabeceras, filtros y la
primera fila inmovilizada. El archivo es para consulta y gestión, no sustituye un
respaldo completo de PostgreSQL ni restaura automáticamente toda la biblioteca.

### Personas desde Excel

**Importar personas** (`/datos?tab=personas`) registra una lista de hasta 5.000 filas.
Necesita las columnas DNI, Apellido paterno y Nombres; Apellido materno, Tipo, Grado,
Sección, Celular y Correo son opcionales, y hay una plantilla para descargar. Se recuperan los ceros iniciales que
Excel quita del DNI. Las filas con errores se muestran y no se registran; los DNI que ya
existen se omiten sin cambiar sus datos, así que se puede volver a cargar la lista corregida.
La RPC `importar_personas(p_filas)` guarda todo en una transacción.

## 16. Contraseñas

- **Mi cuenta** (`/mi-cuenta`): cada usuario cambia la suya indicando la actual.
- **Usuarios y accesos > Contraseña**: un administrador pone una nueva a otro usuario.
  Usa la función `cambiar-contrasena`, que comprueba el rol en el servidor.
- **¿Olvidaste tu contraseña?** (`/recuperar`): envía un enlace que abre
  `/nueva-contrasena`. Requiere las direcciones de la sección 2 (paso 10) y que Supabase
  pueda enviar correos; para uso real conviene configurar un SMTP propio.

## 17. Corregir, renovar y anular

- **Renovar** cambia la fecha límite de un préstamo abierto (`renovar_prestamo`).
- **Anular** cierra un préstamo registrado por error (`anular_prestamo`): libera la
  copia, guarda motivo, fecha y usuario, y lo deja en el historial como «Anulado».
  No cuenta como atraso ni en los reportes.
- **Eliminar persona** y **Eliminar material** solo funcionan si nunca tuvieron
  préstamos. Con historial, se desactiva a la persona o se dan de baja las copias.
- El DNI se puede corregir; el código de credencial y los préstamos se conservan.

## 18. Reglas de préstamo y reportes

`/reglas` (solo administradores) guarda en `ajustes_prestamo` un máximo de materiales
por persona y si se bloquea a quien tiene atrasos. **Ambas reglas vienen apagadas.**
La base las comprueba en `validar_prestamo`; al incumplirse responde con el código
`BL001` y un mensaje que la pantalla muestra tal cual.

`/reportes` muestra la lista de morosos, con filtro por tipo de persona y salón, y los
materiales y personas con más préstamos en un período. Ambos se pueden imprimir.

## 19. Alumnos: salón, avisos y constancias

- `personas.grado` va de 1 a 11: 1 a 6 son primaria y 7 a 11, de 1.° a 5.° de secundaria.
  `src/lib/salon.ts` lo convierte en texto y entiende formas como «3ro B sec.».
- **Pasar de grado** (`/pasar-de-grado`) avanza a todos con `pasar_de_grado(p_cambios)`. Quienes
  terminan quedan inactivos, salvo los que aún deben libros. No se puede deshacer.
- **WhatsApp:** abre un mensaje ya escrito para el celular del apoderado. El sistema no envía
  nada por su cuenta: lo revisa y envía el bibliotecario.
- **Constancia de no adeudo** (`/constancia`): solo aparece si la persona no tiene préstamos
  abiertos, consultados en ese momento. El nombre de la escuela se recuerda en el equipo.

## 20. Registrar libros por ISBN

Al escanear o escribir el ISBN en **Registrar libro nuevo**, `buscarLibroPorIsbn` consulta Open
Library y, si no lo tiene, Google Books. Solo se envía el ISBN. Muchos libros escolares peruanos no
figuran en esos catálogos: entonces se completa a mano. Si el libro ya está registrado, se ofrece
agregar copias.

## 21. Reservas

`/reservas` apunta quién espera un material. `reservas_pendientes()` calcula el turno y qué copias
hay para cada quien. Al devolver un libro reservado se avisa para apartarlo, y al prestarlo o
renovarlo se advierte si alguien lo espera; la decisión es del bibliotecario. Un trigger cierra la
reserva cuando esa persona recibe el libro.

## 22. Inventario

`/inventario` compara lo escaneado en cada estante con lo registrado: lo que falta, lo que está en
otro sitio y lo que figura prestado pero está ahí. Puede durar varios días y hacerse entre varios.
Solo hay un inventario abierto a la vez. Escanear no cambia ninguna copia: cada corrección tiene su
propio botón.

## 23. Consulta pública

`/catalogo` funciona sin cuenta. Usa `catalogo_publico()`, lo único que entrega datos al rol
`anon`: devuelve títulos, autores y cuántas copias hay disponibles, nunca personas ni préstamos.
Viene encendida; un administrador la apaga en `/reglas`, donde también se imprime un cartel con su QR.

## 24. Aplicación instalable y uso sin internet

- `vite.config.ts` genera `/sw.js` a partir de `src/app/service-worker.js`, con la lista de archivos
  de cada versión. Solo se activa en producción. Con internet siempre se abre la versión más nueva.
- `src/lib/sinConexion` guarda en IndexedDB los materiales, copias, préstamos pendientes, reservas y
  catálogos. La copia vence a los 7 días y se borra al cerrar sesión. Incluye nombres y DNI de
  quienes tienen libros: en un equipo compartido hay que cerrar sesión.
- **Sin internet solo se consulta.** Guardar falla al momento y nunca queda en espera, para que un
  préstamo no se registre horas después. Las pantallas sin datos guardados lo dicen.
- **Al publicar, los archivos cambian de nombre.** Una pestaña abierta sigue con los de su versión, que
  `/sw.js` guardó completos (Excel incluido). Si aun así falta uno, `src/lib/versionNueva.ts` lo detecta
  y se ofrece «Volver a cargar».

## 25. Gráficos de la biblioteca

`/panel` responde lo que un bibliotecario se pregunta, en cuatro pestañas: **Hoy** (cifras y tareas
que conviene hacer), **Préstamos y lectores**, **Libros** y **Morosos**. No necesita migración:
calcula con los préstamos, materiales y reservas que ya leen las demás pantallas.

- `calcularPanel.ts` y `periodos.ts` son funciones puras, probadas en `tests/panel-graficos.test.tsx`.
- Los préstamos anulados nunca cuentan. La puntualidad se mide solo donde había fecha límite.
- El tiempo elegido se aplica a toda la pestaña y se compara con un tramo anterior de igual largo.
- Los colores son los tokens `grafico-*` de `styles/index.css`, elegidos para distinguirse también con
  daltonismo, en claro y en oscuro. Ningún dato depende solo del color ni de señalar el gráfico.
