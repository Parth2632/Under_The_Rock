import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-15/400.css'
import '@fontsource/mukta/500.css'
import '@fontsource/mukta/700.css'
import './styles.css'
import App from './App'
import { makeAccount } from './game/account'
import { makeStore } from './game/storage'
import { goHome } from './home'
import { sendPicks } from './story/chose'

// Off on GitHub Pages, which has no server. Railway builds with it on.
const online = import.meta.env.VITE_CROWD === 'on'
const store = makeStore()
// Sign-in also needs the server. With it on, the game opens only for signed-in players. The client id is public: it only names the game to Google.
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const account = online && clientId ? makeAccount(clientId, store) : null

// Fetched while the first page is up, so words never jump.
for (const weight of [500, 700]) document.fonts?.load(`${weight} 20px Mukta`).catch(() => {})

void goHome(import.meta.env.VITE_HOME as string | undefined, location).then((left) => {
  if (left) return
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App store={store} account={account} send={online ? sendPicks : null} />
    </StrictMode>,
  )
})
