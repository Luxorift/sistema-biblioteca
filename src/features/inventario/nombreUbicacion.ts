import type { Ubicacion } from '@/features/catalogos'

export const nombreUbicacion = ({ estante, nivel }: Ubicacion) =>
  `Estante ${estante}, Nivel ${nivel}`
