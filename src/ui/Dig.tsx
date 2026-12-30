import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Day } from '../day/types'
import { makeRound, type Round, type View } from '../dig/round'
import { makeWorld as realWorld, type Hooks, type World } from '../dig/world'
import type { Account } from '../game/account'
import type { Crowd } from '../game/crowdLink'
import { scoreOf } from '../game/history'
import { newGame, score, type Game } from '../game/rules'
import type { Store } from '../game/storage'
import type { Sound } from '../sound/sound'
import { Dare } from './Dare'
import { End, Told } from './Sheets'
import { SoundButtons } from './SoundButton'

export type WorldMaker = (back: HTMLCanvasElement, front: HTMLCanvasElement, hooks: Hooks, stories: number) => World

/** The cards and the result. The round draws inside these parts, so React must never draw them again. */
const Board = memo(function Board() {
  return (
    <>
      <section className="play" data-part="play" hidden aria-label="Put the events in order">
        <div className="ask" data-part="ask">
          <h1 data-part="q" /><p data-part="hint" />
          <div className="fuse"><div className="rope"><i data-part="rope" /><u data-part="spark" /></div><b data-part="time" /></div>
        </div>
        <div className="stack" data-part="stack"><div className="roll" data-part="roll" /></div>
        <div className="acts"><button type="button" className="btn knock" data-part="knock" data-quiet /><button type="button" className="btn" data-part="go" data-quiet>Dig</button></div>
      </section>
      <section className="result" data-part="result" hidden aria-label="How deep you got">
        <h2 data-part="rank" /><p data-part="line" /><p data-part="joke" /><p data-part="found" />
        <button type="button" className="btn" data-part="tell">What really happened</button>
      </section>
      <p className="sr" data-part="say" aria-live="polite" />
    </>
  )
})

interface DigProps {
  day: Day
  today: string
  dare: number | null
  store: Store
  sound: Sound
  crowd: Crowd | null
  account: Account | null
  /** Sign-in, for a player who isn't signed in. The first story is free, so it waits until that one is told. */
  gate: ReactNode
  /** Dates without a game, which a streak steps over. */
  pauses?: string[]
  onOut: () => void
  makeWorld?: WorldMaker
}

/** The whole game on one piece of ground: the street, the cards, the dig and the pages after it. */
export function Dig({ day, today, dare, store, sound, crowd, account, gate, pauses, onOut, makeWorld = realWorld }: DigProps) {
  const root = useRef<HTMLDivElement>(null), back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), round = useRef<Round | null>(null)
  const [view, setView] = useState<View>({ at: 'home' })
  const [game, setGame] = useState<Game>(newGame)
  const [tab, setTab] = useState(0) // kept here, so a story read again brings the player back to the list
  const over = useCallback((g: Game) => {
    onOut()
    store.finish(today)
    store.record(day.date, scoreOf(g))
    void crowd?.finish(day.date, g.results.map((r) => r.points)) // sent now, so the count is often back before the end page
    void account?.sync()
  }, [account, crowd, day.date, onOut, store, today])

  useEffect(() => {
    const key = `${today}|${day.date}`
    const mine = makeRound(root.current!, {
      day, play: sound.play, buzz: () => { if (sound.mode() !== 'off') navigator.vibrate?.(45) },
      makeWorld: (hooks) => makeWorld(back.current!, front.current!, hooks, day.stories.length),
      load: () => store.load(key),
      save: (g) => store.save(key, g),
      show: (v) => { setGame(mine.game()); setView(v) },
      onStart: () => crowd?.wake(day.date),
      onOut: over,
    })
    round.current = mine
    setGame(mine.game())
    return () => { mine.destroy(); round.current = null; setView({ at: 'home' }) }
  }, [day, today, store, sound, crowd, over, makeWorld])
  // A day that already began goes on where it was. Past the first story, that needs a signed-in player.
  const shut = gate !== null, waits = useRef(false)
  useEffect(() => {
    const mine = round.current
    if (!mine) return
    if (!shut && waits.current) { waits.current = false; mine.goOn() } else if (!shut || mine.game().index === 0) mine.resume()
  }, [shut, day, today, store, sound, crowd, over, makeWorld])

  const done = game.phase === 'out', home = view.at === 'home'
  // The digger stands under the words, so he moves when they grow: other letters, a narrower window, a sign-in button.
  useEffect(() => {
    if (!home || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(() => round.current?.settleHome())
    root.current!.querySelectorAll('.home > *').forEach((el) => watch.observe(el))
    return () => watch.disconnect()
  }, [home, shut, done, dare, day, makeWorld])
  useEffect(() => {
    const came = () => round.current?.refit(), { fonts } = document
    fonts?.addEventListener?.('loadingdone', came)
    return () => fonts?.removeEventListener?.('loadingdone', came)
  }, [])
  const next = () => {
    if (shut && game.index === 0 && game.phase === 'dug') { waits.current = true; round.current?.climbOut() } else round.current?.goOn()
  }

  // Music belongs to the first page. The stories and the end page stay quiet, so people can think and read.
  useEffect(() => { sound.musicHere(home); return () => sound.musicHere(false) }, [sound, home])
  return (
    <div className="dig-page" ref={root} data-view="home">
      <canvas ref={back} aria-hidden="true" />
      <div className="app">
        <div className="hud">{view.at === 'end' && <button type="button" className="tag small to-home" onClick={() => round.current?.climbOut()}>Home</button>}<div className="tags" data-part="hud" hidden><div className="tag" data-part="deep">0 m</div><div className="tag small" data-part="count" /></div><SoundButtons sound={sound} tunes={home} /></div>
        {view.at === 'home' && (gate !== null && game.results.length > 0 ? gate : (
          <main className="home">
            <h1>Under the Rock</h1>
            {done ? <p>You dug down {score(game)} m today. The next three open at midnight.</p> : <p>One true story, broken into 6 pieces. Drag them, or tap two to swap, so the first event is on top. Then dig. Stuck? Knock once to see which are right.</p>}
            {!done && dare !== null && <Dare depth={dare} />}
            {gate !== null && dare === null && <p className="aside">The first story needs no sign-in.</p>}
            <button type="button" className="btn" onClick={() => (done ? round.current?.goOn() : round.current?.start())}>{done ? 'See your day' : 'Start digging'}</button>
          </main>
        ))}
        <Board />
        {view.at === 'told' && <Told key={view.story} day={day} game={game} story={view.story} onNext={next} />}
        {view.at === 'end' && <End day={day} game={game} today={today} dare={dare} days={store.days()} pauses={pauses} history={store.history()} crowd={crowd} account={account} tab={tab} onTab={setTab} onRead={(i) => round.current?.tell(i)} />}
      </div>
      <canvas ref={front} className="front" aria-hidden="true" />
    </div>
  )
}
