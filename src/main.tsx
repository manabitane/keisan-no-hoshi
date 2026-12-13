import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './styles/global.css'
import './styles/learning.css'
import './styles/numeric.css'
import './styles/pwa.css'
import './styles/voyage.css'
import './styles/growth.css'
import './styles/adventure.css'
import { startPwa } from './pwa/client'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

startPwa()
