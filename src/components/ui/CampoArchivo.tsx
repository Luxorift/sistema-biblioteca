import { FileSpreadsheet } from 'lucide-react'

interface CampoArchivoProps {
  label: string
  accept: string
  disabled?: boolean
  onElegir: (archivo: File) => void
}

export function CampoArchivo({ label, accept, disabled, onElegir }: CampoArchivoProps) {
  return (
    <label className="border-borde-campo block space-y-3 rounded-2xl border-2 border-dashed bg-white p-5 text-lg font-bold">
      <span className="flex items-center gap-3">
        <FileSpreadsheet aria-hidden size={26} className="text-realce shrink-0" />
        {label}
      </span>
      <input
        className="text-tinta-suave file:bg-primario hover:file:bg-primario-oscuro block w-full cursor-pointer font-normal file:mr-4 file:min-h-12 file:cursor-pointer file:rounded-xl file:border-0 file:px-5 file:text-lg file:font-bold file:text-white disabled:cursor-not-allowed disabled:opacity-55 max-sm:file:mb-2 max-sm:file:block"
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={(evento) => {
          const archivo = evento.target.files?.[0]
          if (archivo) onElegir(archivo)
          // Permite volver a elegir el mismo archivo después de corregirlo.
          evento.target.value = ''
        }}
      />
    </label>
  )
}
