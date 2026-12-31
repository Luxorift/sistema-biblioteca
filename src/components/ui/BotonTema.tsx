import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'
import { Button } from './Button'
import { botonCabecera } from './estilos'

export function BotonTema() {
  const { tema, alternarTema } = useTheme()
  const esOscuro = tema === 'oscuro'

  return (
    <Button
      variante="secundario"
      icono={esOscuro ? Sun : Moon}
      className={botonCabecera}
      onClick={alternarTema}
      aria-label={esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      <span className="md:hidden">{esOscuro ? 'Claro' : 'Oscuro'}</span>
      <span className="max-md:hidden">{esOscuro ? 'Modo claro' : 'Modo oscuro'}</span>
    </Button>
  )
}
