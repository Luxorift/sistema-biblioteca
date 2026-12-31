import { IdCard, Pencil } from 'lucide-react'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Button } from '@/components/ui/Button'
import { Insignia } from '@/components/ui/Insignia'
import { Tabla } from '@/components/ui/Tabla'
import { nombreSalon } from '@/lib/salon'
import type { Persona } from '../types'

interface TablaPersonasProps {
  personas: Persona[]
  onEditar: (persona: Persona) => void
}

export function TablaPersonas({ personas, onEditar }: TablaPersonasProps) {
  return (
    <Tabla
      columnas={[
        'Persona',
        'Credencial',
        'DNI',
        'Tipo y salón',
        'Contacto',
        'Estado',
        'Acciones',
      ]}
      anchoMinimo="min-w-225"
      accionesFijas
    >
      <tbody>
        {personas.map((persona) => (
          <tr key={persona.id}>
            <td className="font-bold">
              {[persona.apellidoPaterno, persona.apellidoMaterno]
                .filter(Boolean)
                .join(' ')}
              , {persona.nombres}
            </td>
            <td className="font-mono">{persona.codigo}</td>
            <td>{persona.dni}</td>
            <td>
              {persona.tipoPersona}
              <span className="text-tinta-suave block">
                {nombreSalon(persona.grado, persona.seccion)}
              </span>
            </td>
            <td>
              {persona.celular ?? (!persona.correo && '—')}
              <span className="block">{persona.correo}</span>
            </td>
            <td>
              <Insignia tono={persona.activo ? 'exito' : 'neutro'}>
                {persona.activo ? 'Activo' : 'Inactivo'}
              </Insignia>
            </td>
            <td>
              <div className="flex flex-wrap gap-2">
                <Button
                  icono={Pencil}
                  variante="secundario"
                  onClick={() => onEditar(persona)}
                >
                  Editar datos
                </Button>
                <BotonEnlace icono={IdCard} to={`/credenciales?codigo=${persona.codigo}`}>
                  Ver credencial
                </BotonEnlace>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </Tabla>
  )
}
