import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { loadPauses, type Pause } from './day/pauses'
import { todayInIndia } from './day/today'
import type { Account, AccountState } from './game/account'
import { makeStore, type Store } from './game/storage'
import { sendPicks } from './story/chose'
import { loadPicks, loadTale, type Tale } from './story/tales'
import { Paused } from './ui/Paused'

type Loaded = { today: string } & ({ tale: Tale; pauses: string[] } | { pause: Pause })
export interface AppProps {
  pauses?: typeof loadPauses
  tales?: typeof loadTale
  store?: Store
  account?: Account | null
  /** Sends today's picks to our server. Null where there is none. */
  send?: typeof sendPicks | null
  /** Opens the page afresh. */
  reload?: () => void
}
const TaleApp = lazy(() => import('./TaleApp'))
const never = () => () => {}, nobody = (): AccountState | null => null
const fresh = () => location.reload()
const oneStore = makeStore()
const PATIENCE = 5000 // ms the first page waits for the account. Without an answer the game opens anyway.
const wait = <p className="full-page" role="status">One moment…</p>

/** Opens today: its picture stories, or the words of a paused day. */
export default function App({ pauses = loadPauses, tales = loadTale, store = oneStore, account = null, send = null, reload = fresh }: AppProps) {
  const [loaded, setLoaded] = useState<Loaded | 'failed' | null>(null)
  const person = useSyncExternalStore(account?.subscribe ?? never, account?.state ?? nobody)
  // A day finished on this page stays readable, even when the login ends meanwhile.
  const [finished, setFinished] = useState(false)
  const finish = useCallback(() => setFinished(true), []), fail = useCallback(() => setLoaded('failed'), [])
  // Sends what's waiting, and brings days from other devices. A day already played elsewhere must be known before a story opens, also right after a sign-in.
  const inside = person?.status === 'in', [asked, setAsked] = useState(false)
  useEffect(() => {
    if (!inside || !account) { setAsked(false); return }
    const known = () => setAsked(true), timer = setTimeout(known, PATIENCE)
    void account.sync().then(known, known)
    return () => clearTimeout(timer)
  }, [account, inside])

  const start = useCallback(() => {
    let current = true
    const today = todayInIndia(new Date())
    setLoaded(null)
    setFinished(false)
    // Both are asked for at once, so the list costs no time.
    void Promise.all([pauses(), tales(today)]).then(([list, tale]) => {
      if (!current) return
      const pause = list.find((p) => p.date === today)
      setLoaded(pause ? { pause, today } : tale ? { tale, today, pauses: list.map((p) => p.date) } : 'failed')
    })
    return () => { current = false }
  }, [pauses, tales])
  useEffect(() => start(), [start])

  // A tab left open overnight: once that day is finished, or was never begun, coming back opens the new one.
  // It loads the whole page again, so the tab gets the newest game too. Without internet that would show an error page, so it only asks for the day.
  useEffect(() => {
    if (!loaded || loaded === 'failed') return
    const check = () => {
      if (document.visibilityState === 'hidden' || todayInIndia(new Date()) === loaded.today) return
      if ('tale' in loaded && !finished && Object.keys(loadPicks(loaded.today)).length) return
      if (navigator.onLine === false) start()
      else reload()
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [loaded, start, reload, finished])

  if (loaded === null) return wait
  if (loaded === 'failed') {
    return (
      <main className="full-page" role="alert">
        <p>Today’s stories didn’t load.</p>
        <button type="button" className="btn" onClick={() => start()}>Try again</button>
      </main>
    )
  }
  if ('pause' in loaded) return <Paused pause={loaded.pause} />
  if (inside && !asked && !finished && !store.days().includes(loaded.today)) return wait
  return <Suspense fallback={wait}><TaleApp key={loaded.today} tale={loaded.tale} pauses={loaded.pauses} store={store} account={account} shut={!!account && person?.status !== 'in' && !finished} onOut={finish} onFail={fail} send={send} /></Suspense>
}
