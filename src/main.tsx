import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import '@fontsource/literata/latin-700.css'
import '@/styles/index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { queryClient } from '@/app/queryClient'
import { escucharInstalacion } from '@/lib/instalacion'
import { vigilarConexion } from '@/lib/sinConexion/conexion'
import { usarCopiaLocal } from '@/lib/sinConexion/copiaLocal'
import { vigilarVersion } from '@/lib/versionNueva'

escucharInstalacion()
vigilarConexion()
vigilarVersion()
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js').catch(() => {})

// La copia guardada debe estar lista antes de la primera pantalla.
void usarCopiaLocal(queryClient).finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
