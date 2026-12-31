import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'

interface DialogProps {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  /** Más ancho para formularios largos (editar material, etc.). */
  anchoAmplio?: boolean
  children: ReactNode
}

export function Dialog({
  abierto,
  titulo,
  onCerrar,
  anchoAmplio = false,
  children,
}: DialogProps) {
  const tituloId = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento) return
    if (abierto && !elemento.open) elemento.showModal()
    if (!abierto && elemento.open) elemento.close()
  }, [abierto])
  if (!abierto) return null
  return (
    <dialog
      ref={dialogo}
      aria-labelledby={tituloId}
      onCancel={(evento) => {
        evento.preventDefault()
        onCerrar()
      }}
      className={`border-borde bg-papel text-tinta m-auto w-[calc(100%-2rem)] rounded-3xl border p-0 shadow-2xl backdrop:bg-black/55 ${anchoAmplio ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      <div className="border-borde flex items-center justify-between gap-4 border-b bg-white px-5 py-4">
        <h2 id={tituloId} className="text-2xl font-bold">
          {titulo}
        </h2>
        <Button
          variante="secundario"
          icono={X}
          onClick={onCerrar}
          aria-label="Cerrar ventana"
        >
          Cerrar
        </Button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
