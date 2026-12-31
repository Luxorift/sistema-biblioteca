import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

// Verdadero mientras el navegador prepara la impresión. Permite dibujar miles de etiquetas
// solo cuando van al papel; flushSync las deja listas antes de que se tome la hoja.
export function useImprimiendo(): boolean {
  const [imprimiendo, setImprimiendo] = useState(false)
  useEffect(() => {
    const empezar = () => flushSync(() => setImprimiendo(true))
    const terminar = () => setImprimiendo(false)
    window.addEventListener('beforeprint', empezar)
    window.addEventListener('afterprint', terminar)
    return () => {
      window.removeEventListener('beforeprint', empezar)
      window.removeEventListener('afterprint', terminar)
    }
  }, [])
  return imprimiendo
}
