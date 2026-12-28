import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { Cave, makeCaveEngine } from './cave/Cave'
import type { CaveMotion } from './cave/CaveEngine'
import { roomLook } from './cave/rooms'
import { loadDay, todayInIndia } from './day/loadDay'
import type { Day } from './day/types'
import { readDare } from './game/dare'
import { score } from './game/game'
import type { Account } from './game/account'
import type { Checker } from './game/checker'
import type { Crowd } from './game/crowdLink'
import { makeStore, type Store } from './game/storage'
import { asAnswers, shownTo } from './judge/judge'
import { makeSound, type Sound } from './sound/sound'
import { AnswerBar } from './ui/AnswerBar'
import { Gate } from './ui/Gate'
import { SoundButtons } from './ui/SoundButton'
import { Results } from './ui/Results'
import { Stone } from './ui/Rock'
import { Sign } from './ui/Sign'
import { Tally } from './ui/Tally'
import { TOPIC_LOOKS } from './ui/topics'
import { useRound } from './ui/useRound'
import { useStage } from './ui/useStage'

export interface AppProps {
  load?: typeof loadDay
  store?: Store
  makeEngine?: (root: HTMLElement) => CaveMotion
  sound?: Sound
  /** The other players. Left out while there's no server. */
  crowd?: Crowd | null
  /** With an account, nobody plays before signing in. Left out where there's no server. */
  account?: Account | null
  /** Judges answers that aren't on the list. Left out where there's no server. */
  checker?: Checker | null
}
const never = () => () => {}, nobody = () => null
type Loaded = { day: Day; repeat: boolean; today: string }

export default function App({ load = loadDay, store: given, makeEngine = makeCaveEngine, sound: givenSound, crowd = null, account = null, checker = null }: AppProps) {
  const store = useMemo(() => given ?? makeStore(), [given])
  const sound = useMemo(() => givenSound ?? makeSound(), [givenSound])
  useEffect(() => sound.attach(), [sound])
  const [loaded, setLoaded] = useState<Loaded | 'failed' | null>(null)
  const person = useSyncExternalStore(account?.subscribe ?? never, account?.state ?? nobody)
  // A day finished on this page stays readable, even when the login ends meanwhile.
  const [finished, setFinished] = useState(false)
  const finish = useCallback(() => setFinished(true), [])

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

  if (loaded === null) return <p className="full-page" role="status">Digging up today's questions…</p>
  if (loaded === 'failed') {
    return (
      <main className="full-page" role="alert">
        <p>Today's questions didn't load.</p>
        <button type="button" className="main" onClick={start}>Try again</button>
      </main>
    )
  }
  const dare = readDare(location.search, loaded.day.date)
  if (account && person?.status !== 'in' && !finished) return <Gate account={account} dare={dare} />
  return <Round key={`${loaded.today}|${loaded.day.date}`} {...loaded} dare={dare} store={store} makeEngine={makeEngine} sound={sound} crowd={loaded.repeat ? null : crowd} account={account} checker={checker} onOut={finish} />
}

function Round({ dare, day, repeat, today, store, makeEngine, sound, crowd, account, checker, onOut }: Loaded & { checker: Checker | null } & { dare: number | null; onOut: () => void; store: Store; sound: Sound; crowd: Crowd | null; account: Account | null; makeEngine: (root: HTMLElement) => CaveMotion }) {
  const round = useRound(day, today, store, sound, crowd, account, onOut, checker, repeat ? 'backup' : day.date)
  useSyncExternalStore(account?.subscribe ?? never, account?.state ?? nobody) // days can arrive from another phone
  const { game, solved, busy, launching } = round
  const frame = useRef<HTMLDivElement>(null)
  useStage(frame)
  const out = game.phase === 'out'
  const topic = out ? null : day.questions[game.index].topic

  const header = (
    <>
      <h1>Under the Rock</h1>
      <div className="stones" role="img" aria-label={`${solved.filter(Boolean).length} of 7 cracked${game.results.length ? `: ${game.results.map((r) => (r.solved ? r.category ?? 'solved' : 'missed')).join(', ')}` : ''}`}>
        {solved.map((s, i) => <Stone key={i} category={game.results[i]?.category} className={s ? 'done' : !out && i === game.index ? 'now' : game.results[i] ? 'lost' : ''} style={{ '--stone': TOPIC_LOOKS[day.questions[i].topic].light } as CSSProperties} />)}
      </div>
      <Tally points={score(game)} />
    </>
  )
  return (
    <div className={`frame ${game.phase} ${launching ? 'launching' : ''}`} ref={frame} data-room={topic ?? ''} style={roomLook(topic) as CSSProperties}>
      <Cave today={today} makeEngine={makeEngine} onReady={round.onReady} topic={topic} header={header}>
        {!out && <Sign question={day.questions[game.index]} game={game} message={round.message} repeat={repeat} waiting={round.waiting} dare={dare} />}
      </Cave>
      <SoundButtons sound={sound} />
      {launching && <button type="button" className="skip-launch" onClick={round.skipLaunch}>Skip</button>}
      {!out && !launching && (
        <AnswerBar
          game={game} accepted={shownTo(day.questions[game.index], game.found, asAnswers(game.extra))} looking={round.looking} ask={round.ask} said={round.said} busy={busy} waiting={round.waiting} allSolved={solved.every(Boolean)} nextRoom={day.questions[game.index + 1]?.topic}
          onBegin={round.begin} onStart={round.startClock} onSubmit={round.submit} onSkip={round.skip} onNext={round.next}
        />
      )}
      {out && <Results dare={dare} day={day} game={game} daysPlayed={store.daysPlayed()} today={today} days={store.days()} history={store.history()} repeat={repeat} crowd={crowd} account={account} />}
    </div>
  )
}
