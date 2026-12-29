import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { loadDay, todayInIndia } from './day/loadDay'
import type { Day } from './day/types'
import type { Account, AccountState } from './game/account'
import type { Crowd } from './game/crowdLink'
import { readDare } from './game/dare'
import { makeStore, type Store } from './game/storage'
import { makeSound, type Sound } from './sound/sound'
import { Dig, type WorldMaker } from './ui/Dig'
import { Gate } from './ui/Gate'

interface Loaded { day: Day; repeat: boolean; today: string }
export interface AppProps {
  load?: typeof loadDay
  store?: Store
  sound?: Sound
  crowd?: Crowd | null
  account?: Account | null
  makeWorld?: WorldMaker
}
const never = () => () => {}, nobody = (): AccountState | null => null
const oneStore = makeStore(), oneSound = makeSound()

export default function App({ load = loadDay, store = oneStore, sound = oneSound, crowd = null, account = null, makeWorld }: AppProps) {
  const [loaded, setLoaded] = useState<Loaded | 'failed' | null>(null)
  const person = useSyncExternalStore(account?.subscribe ?? never, account?.state ?? nobody)
  // A day finished on this page stays readable, even when the login ends meanwhile.
  const [finished, setFinished] = useState(false)
  const finish = useCallback(() => setFinished(true), [])
  useEffect(() => sound.attach(), [sound])
  useEffect(() => { void account?.sync() }, [account]) // sends what's waiting, and brings days from other devices

  const start = useCallback(() => {
    let current = true
    const now = new Date()
    setLoaded(null)
    setFinished(false)
    const today = todayInIndia(now)
    load(now, undefined, store.load(`${today}|${today}`) !== null).then(
      (result) => { if (current) setLoaded({ ...result, today }) },
      () => { if (current) setLoaded('failed') },
    )
    return () => { current = false }
  }, [load, store])
  useEffect(() => start(), [start])

  // A tab left open overnight: once that day is finished, coming back opens the new one.
  useEffect(() => {
    if (!loaded || loaded === 'failed') return
    const check = () => {
      if (document.visibilityState === 'hidden' || todayInIndia(new Date()) === loaded.today) return
      if (store.load(`${loaded.today}|${loaded.day.date}`)?.phase === 'out') start()
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [loaded, store, start])

  if (loaded === null) return <p className="full-page" role="status">Digging up today’s stories…</p>
  if (loaded === 'failed') {
    return (
      <main className="full-page" role="alert">
        <p>Today’s stories didn’t load.</p>
        <button type="button" className="btn" onClick={start}>Try again</button>
      </main>
    )
  }
  const { day, repeat, today } = loaded, dare = readDare(location.search, day.date)
  const shut = account && person?.status !== 'in' && !finished
  return <Dig key={`${today}|${day.date}`} day={day} today={today} repeat={repeat} dare={dare} store={store} sound={sound} crowd={repeat ? null : crowd} account={account} makeWorld={makeWorld} onOut={finish} gate={shut ? <Gate account={account} dare={dare} /> : null} />
}
