import { useEffect, useState } from 'react'

const DURACION_MS = 6000

/** Aviso que se borra solo. Cada mensaje nuevo empieza a contar desde cero. */
export function useMensajeTemporal() {
  const [aviso, setAviso] = useState<{ texto: string } | null>(null)
  useEffect(() => {
    if (!aviso) return
    const espera = setTimeout(() => setAviso(null), DURACION_MS)
    return () => clearTimeout(espera)
  }, [aviso])
  return [aviso?.texto ?? null, (texto: string) => setAviso({ texto })] as const
}
