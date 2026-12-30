import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { BACKUP_DATES, loadDay, todayInIndia } from './day/loadDay'
import { loadPauses, type Pause } from './day/pauses'
import type { Day } from './day/types'
import type { Account, AccountState } from './game/account'
import type { Crowd } from './game/crowdLink'
import { readDare } from './game/dare'
import { makeStore, type Store } from './game/storage'
import { makeSound, type Sound } from './sound/sound'
import { sendPicks } from './story/chose'
import { loadPicks, loadTale, type Tale } from './story/tales'
import { Dig, type WorldMaker } from './ui/Dig'
import { Gate } from './ui/Gate'
import { Paused } from './ui/Paused'

interface Loaded { day: Day; repeat: boolean; today: string; pauses: string[] }
interface Telling { tale: Tale; today: string; pauses: string[] }
interface Quiet { pause: Pause; today: string }
export interface AppProps {
  load?: typeof loadDay
  pauses?: typeof loadPauses
  tales?: typeof loadTale
  store?: Store
  sound?: Sound
  crowd?: Crowd | null
  account?: Account | null
  makeWorld?: WorldMaker
  /** Opens the page afresh. */
  reload?: () => void
}
const TaleApp = lazy(() => import('./TaleApp'))
const never = () => () => {}, nobody = (): AccountState | null => null
const fresh = () => location.reload()
const oneStore = makeStore(), oneSound = makeSound()

export default function App({ load = loadDay, pauses = loadPauses, tales = loadTale, store = oneStore, sound = oneSound, crowd = null, account = null, makeWorld, reload = fresh }: AppProps) {
  const [loaded, setLoaded] = useState<Loaded | Telling | Quiet | 'failed' | null>(null)
  const person = useSyncExternalStore(account?.subscribe ?? never, account?.state ?? nobody)
  // A day finished on this page stays readable, even when the login ends meanwhile.
  const [finished, setFinished] = useState(false)
  const finish = useCallback(() => setFinished(true), [])
  const playable = loaded !== null && loaded !== 'failed' && 'day' in loaded
  useEffect(() => (playable ? sound.attach() : undefined), [sound, playable]) // a paused day has no sound at all
  useEffect(() => { void account?.sync() }, [account]) // sends what's waiting, and brings days from other devices

  /** `plain` asks for the ordering game, when the picture stories could not be opened. */
  const start = useCallback((plain = false) => {
    let current = true
    const now = new Date()
    setLoaded(null)
    setFinished(false)
    const today = todayInIndia(now)
    const show = (next: Loaded | Telling | Quiet | 'failed') => { if (current) setLoaded(next) }
    // Someone who already finished the ordering game today keeps that result. A half-played one gives way to the picture stories.
    const played = store.load(`${today}|${today}`)?.phase === 'out'
    const pictures = plain || played ? null : tales(today)
    const story = load(now, undefined, [today, ...BACKUP_DATES].some((date) => store.load(`${today}|${date}`) !== null)).catch(() => null) // both are asked for at once, so the list costs no time
    void pauses().then(async (list) => {
      const pause = list.find((p) => p.date === today)
      if (pause) return show({ pause, today })
      const tale = await pictures
      if (tale) return show({ tale, today, pauses: list.map((p) => p.date) })
      const result = await story
      show(result ? { ...result, today, pauses: list.map((p) => p.date) } : 'failed')
    })
    return () => { current = false }
  }, [load, pauses, tales, store])
  useEffect(() => start(), [start])
  const plain = useCallback(() => { start(true) }, [start])

  // A tab left open overnight: once that day is finished, or was never begun, coming back opens the new one.
  // It loads the whole page again, so the tab gets the newest game too. Without internet that would show an error page, so it only asks for the day.
  useEffect(() => {
    if (!loaded || loaded === 'failed') return
    const check = () => {
      if (document.visibilityState === 'hidden' || todayInIndia(new Date()) === loaded.today) return
      if ('tale' in loaded) { if (!finished && Object.keys(loadPicks(loaded.today)).length) return }
      const saved = 'pause' in loaded || 'tale' in loaded ? null : store.load(`${loaded.today}|${loaded.day.date}`)
      if (saved && saved.phase !== 'out') return
      if (navigator.onLine === false) start()
      else reload()
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [loaded, store, start, reload, finished])

  if (loaded === null) return <p className="full-page" role="status">One moment…</p>
  if (loaded === 'failed') {
    return (
      <main className="full-page" role="alert">
        <p>Today’s stories didn’t load.</p>
        <button type="button" className="btn" onClick={() => start()}>Try again</button>
      </main>
    )
  }
  if ('pause' in loaded) return <Paused pause={loaded.pause} />
  if ('tale' in loaded) return <Suspense fallback={<p className="full-page" role="status">One moment…</p>}><TaleApp key={loaded.today} tale={loaded.tale} pauses={loaded.pauses} store={store} account={account} shut={!!account && person?.status !== 'in' && !finished} onOut={finish} onFail={plain} send={crowd ? sendPicks : null} /></Suspense>
  const { day, repeat, today } = loaded, dare = readDare(location.search, day.date)
  const shut = account && person?.status !== 'in' && !finished
  return <Dig key={`${today}|${day.date}`} day={day} today={today} dare={dare} store={store} sound={sound} crowd={repeat ? null : crowd} account={account} pauses={loaded.pauses} makeWorld={makeWorld} onOut={finish} gate={shut ? <Gate account={account} dare={dare} more={day.stories.length - 1} /> : null} />
}
