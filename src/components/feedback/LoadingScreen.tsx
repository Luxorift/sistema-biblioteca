import { IndicadorCarga } from './IndicadorCarga'

export function LoadingScreen() {
  return (
    <div className="bg-papel grid min-h-dvh place-items-center">
      <IndicadorCarga
        mensaje="Iniciando biblioteca…"
        subtexto="Comprobando credenciales y preparando el sistema escolar."
        pantallaCompleta
      />
    </div>
  )
}
