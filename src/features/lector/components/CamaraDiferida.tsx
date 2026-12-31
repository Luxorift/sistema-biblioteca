import { lazy, Suspense, type ComponentProps } from 'react'
import { IndicadorCarga } from '@/components/feedback'

// El motor de lectura pesa: solo se descarga al abrir la cámara.
const CamaraLector = lazy(async () => ({
  default: (await import('./CamaraLector')).CamaraLector,
}))

export function CamaraDiferida(props: ComponentProps<typeof CamaraLector>) {
  return (
    <Suspense fallback={<IndicadorCarga mensaje="Preparando la cámara…" />}>
      <CamaraLector {...props} />
    </Suspense>
  )
}
