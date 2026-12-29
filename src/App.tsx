import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { BACKUP_DATES, loadDay, todayInIndia } from './day/loadDay'
import { loadPauses, type Pause } from './day/pauses'
import type { Day } from './day/types'
import type { Account, AccountState } from './game/account'
import type { Crowd } from './game/crowdLink'
import { readDare } from './game/dare'
import { makeStore, type Store } from './game/storage'
import { makeSound, type Sound } from './sound/sound'
import { Dig, type WorldMaker } from './ui/Dig'
import { Gate } from './ui/Gate'
import { Paused } from './ui/Paused'

interface Loaded { day: Day; repeat: boolean; today: string; pauses: string[] }
interface Quiet { pause: Pause; today: string }
export interface AppProps {
  load?: typeof loadDay
  pauses?: typeof loadPauses
  store?: Store
  sound?: Sound
  crowd?: Crowd | null
  account?: Account | null
  makeWorld?: WorldMaker
}
const never = () => () => {}, nobody = (): AccountState | null => null
const oneStore = makeStore(), oneSound = makeSound()

export default function App({ load = loadDay, pauses = loadPauses, store = oneStore, sound = oneSound, crowd = null, account = null, makeWorld }: AppProps) {
  const [loaded, setLoaded] = useState<Loaded | Quiet | 'failed' | null>(null)
  const person = useSyncExternalStore(account?.subscribe ?? never, account?.state ?? nobody)
  // A day finished on this page stays readable, even when the login ends meanwhile.
  const [finished, setFinished] = useState(false)
  const finish = useCallback(() => setFinished(true), [])
  const playable = loaded !== null && loaded !== 'failed' && 'day' in loaded
  useEffect(() => (playable ? sound.attach() : undefined), [sound, playable]) // a paused day has no sound at all
  useEffect(() => { void account?.sync() }, [account]) // sends what's waiting, and brings days from other devices

  const start = useCallback(() => {
    let current = true
    const now = new Date()
    setLoaded(null)
    setFinished(false)
    const today = todayInIndia(now)
    const show = (next: Loaded | Quiet | 'failed') => { if (current) setLoaded(next) }
    const story = load(now, undefined, [today, ...BACKUP_DATES].some((date) => store.load(`${today}|${date}`) !== null)).catch(() => null) // both are asked for at once, so the list costs no time
    void pauses().then(async (list) => {
      const pause = list.find((p) => p.date === today)
      if (pause) return show({ pause, today })
      const result = await story
      show(result ? { ...result, today, pauses: list.map((p) => p.date) } : 'failed')
    })
    return () => { current = false }
  }, [load, pauses, store])
  useEffect(() => start(), [start])

  // A tab left open overnight: once that day is finished, coming back opens the new one.
  useEffect(() => {
    if (!loaded || loaded === 'failed') return
    const check = () => {
      if (document.visibilityState === 'hidden' || todayInIndia(new Date()) === loaded.today) return
      if ('pause' in loaded || store.load(`${loaded.today}|${loaded.day.date}`)?.phase === 'out') start()
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [loaded, store, start])

  if (loaded === null) return <p className="full-page" role="status">One moment…</p>
  if (loaded === 'failed') {
    return (
      <main className="full-page" role="alert">
        <p>Today’s stories didn’t load.</p>
        <button type="button" className="btn" onClick={start}>Try again</button>
      </main>
    )
  }
  if ('pause' in loaded) return <Paused pause={loaded.pause} />
  const { day, repeat, today } = loaded, dare = readDare(location.search, day.date)
  const shut = account && person?.status !== 'in' && !finished
  return <Dig key={`${today}|${day.date}`} day={day} today={today} dare={dare} store={store} sound={sound} crowd={repeat ? null : crowd} account={account} pauses={loaded.pauses} makeWorld={makeWorld} onOut={finish} gate={shut ? <Gate account={account} dare={dare} more={day.stories.length - 1} /> : null} />
}
