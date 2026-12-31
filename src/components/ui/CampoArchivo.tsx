interface CampoArchivoProps {
  label: string
  accept: string
  disabled?: boolean
  onElegir: (archivo: File) => void
}

export function CampoArchivo({ label, accept, disabled, onElegir }: CampoArchivoProps) {
  return (
    <label className="border-borde block space-y-2 rounded-2xl border-2 bg-white p-5 text-lg font-bold">
      {label}
      <input
        className="block min-h-12 w-full"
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
