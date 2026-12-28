import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/600.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource/baloo-2/800.css'
import '@fontsource/rozha-one/400.css'
import './styles.css'
import App from './App'
import { makeAccount } from './game/account'
import { makeChecker } from './game/checker'
import { makeCrowd } from './game/crowdLink'
import { makeStore } from './game/storage'

// Off until the server is online. GitHub Pages has no server, so the published game stays as it is.
const crowd = import.meta.env.VITE_CROWD === 'on' ? makeCrowd() : null
const store = makeStore()
// Sign-in also needs the server. With it on, the game opens only for signed-in players. The client id is public: it only names the game to Google.
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const account = crowd && clientId ? makeAccount(clientId, store) : null
const checker = account ? makeChecker() : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} crowd={crowd} account={account} checker={checker} />
  </StrictMode>,
)
