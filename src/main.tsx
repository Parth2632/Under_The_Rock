import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-15/400.css'
import '@fontsource/mukta/500.css'
import '@fontsource/mukta/700.css'
import './styles.css'
import App from './App'
import { makeAccount } from './game/account'
import { makeCrowd } from './game/crowdLink'
import { makeStore } from './game/storage'

// Off on GitHub Pages, which has no server. Railway builds with it on.
const crowd = import.meta.env.VITE_CROWD === 'on' ? makeCrowd() : null
const store = makeStore()
// Sign-in also needs the server. With it on, the game opens only for signed-in players. The client id is public: it only names the game to Google.
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const account = crowd && clientId ? makeAccount(clientId, store) : null

// The cards fit their words to this font, so it is fetched while the first page is up.
for (const weight of [500, 700]) document.fonts?.load(`${weight} 20px Mukta`).catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} crowd={crowd} account={account} />
  </StrictMode>,
)
