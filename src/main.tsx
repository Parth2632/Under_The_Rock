import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/600.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource/baloo-2/800.css'
import '@fontsource/rozha-one/400.css'
import './styles.css'
import App from './App'
import { makeCrowd } from './game/crowdLink'

// Off until the server is online. GitHub Pages has no server, so the published game stays as it is.
const crowd = import.meta.env.VITE_CROWD === 'on' ? makeCrowd() : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App crowd={crowd} />
  </StrictMode>,
)
