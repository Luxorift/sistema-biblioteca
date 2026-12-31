import { Tarjeta } from '@/components/ui/Tarjeta'
import { useAuth } from '@/features/auth'
import { BotonEscanear, EntradaCodigo } from '@/features/lector'
import { secciones, type GrupoSeccion } from '@/lib/secciones'
import { ActionTile, ActionTileCompacta } from './ActionTile'
import { PorAtender } from './PorAtender'

export function HomePage() {
  const { perfil } = useAuth()
  const esAdmin = perfil?.rol === 'admin'
  const delGrupo = (grupo: GrupoSeccion) =>
    secciones.filter(
      (seccion) => seccion.grupo === grupo && (esAdmin || !seccion.soloAdmin),
    )
  const compactas = (grupo: GrupoSeccion) => (
    <div className="grid gap-4 md:grid-cols-2">
      {delGrupo(grupo).map((seccion) => (
        <ActionTileCompacta key={seccion.id} seccion={seccion} />
      ))}
    </div>
  )

  return (
    <div className="space-y-10">
      <div className="space-y-5">
        <div>
          <h1 className="text-4xl font-bold">
            Hola, {perfil?.nombre.split(' ')[0] ?? 'Bibliotecario'}
          </h1>
          <p className="text-tinta-suave mt-1 text-xl">¿Qué quieres hacer hoy?</p>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
          <Tarjeta aria-label="Atención rápida">
            <h2 className="text-2xl font-bold">Prestar, devolver o consultar</h2>
            <EntradaCodigo>
              <BotonEscanear texto="Usar la cámara" />
            </EntradaCodigo>
          </Tarjeta>
          <PorAtender />
        </div>
      </div>

      <section className="space-y-4" aria-labelledby="uso-diario">
        <h2 id="uso-diario" className="text-2xl font-bold">
          Cada día
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {delGrupo('diario').map((seccion) => (
            <ActionTile key={seccion.id} seccion={seccion} />
          ))}
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="cuidar-biblioteca">
        <h2 id="cuidar-biblioteca" className="text-2xl font-bold">
          Organizar la biblioteca
        </h2>
        {compactas('biblioteca')}
      </section>

      {esAdmin && (
        <section className="space-y-4" aria-labelledby="administracion">
          <h2 id="administracion" className="text-2xl font-bold">
            Administración
          </h2>
          {compactas('administracion')}
        </section>
      )}
    </div>
  )
}
