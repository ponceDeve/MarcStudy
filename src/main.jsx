import './lib/vozNativa' // debe ir primero
import './lib/botonAtras'
import { iniciarNotificaciones } from './utils/notificaciones'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/300.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/baloo-2/600.css'
import '@fontsource/baloo-2/700.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import 'bootstrap-icons/font/bootstrap-icons.min.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.scss'
import App from './App.jsx'
import { ConflictoNube } from './components/CuentaGoogle'
import { iniciarNube } from './lib/nube'

iniciarNotificaciones()
iniciarNube()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <ConflictoNube />
  </StrictMode>,
)