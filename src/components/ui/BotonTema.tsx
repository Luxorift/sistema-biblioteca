import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'
import { Button } from './Button'

interface BotonTemaProps {
  /** Si es true, muestra solo el ícono con un tooltip/aria-label accesible. */
  compacto?: boolean
}

export function BotonTema({ compacto = false }: BotonTemaProps) {
  const { tema, alternarTema } = useTheme()
  const esOscuro = tema === 'oscuro'

  return (
    <Button
      variante="secundario"
      onClick={alternarTema}
      aria-label={esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      {esOscuro ? (
        <>
          <Moon aria-hidden size={22} className="text-amber-400" />
          {!compacto && <span className="hidden sm:inline">Modo Claro</span>}
        </>
      ) : (
        <>
          <Sun aria-hidden size={22} className="text-amber-600" />
          {!compacto && <span className="hidden sm:inline">Modo Oscuro</span>}
        </>
      )}
    </Button>
  )
}
