import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Button } from './Button'
import { TextField, type TextFieldProps } from './TextField'

// Campo de contraseña con botón para ver lo que se escribe (ayuda a evitar errores de tipeo).
export function PasswordField(props: Omit<TextFieldProps, 'type'>) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="space-y-2">
      <TextField {...props} type={visible ? 'text' : 'password'} />
      <Button
        variante="secundario"
        icono={visible ? EyeOff : Eye}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      </Button>
    </div>
  )
}
