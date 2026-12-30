import { useEffect, useMemo, useRef, useState } from 'react'
import { cardPics } from '../story/pics'
import { stage, type Show } from '../story/stage'
import { artBox } from '../story/things'
import { matched } from '../story/trial'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { still } from '../story/world'
import { SoundButtons } from './SoundButton'

/** Seconds for each choice. When they run out nothing is lost: the story goes the way it really went. */
const LIMIT = 45, CLOCK = 'utr:story-clock', READ_MS = 2300
const clockSaved = () => { try { return localStorage.getItem(CLOCK) !== 'off' } catch { return true } }
/** Sand running out above the choices. It waits while the page is hidden. */
function Clock({ sound, over }: { sound: StorySound; over: () => void }) {
  const bar = useRef<HTMLElement>(null), end = useRef(over)
  useEffect(() => { end.current = over })
  useEffect(() => {
    let used = 0, last = performance.now(), told = 4
    const id = setInterval(() => {
      const now = performance.now(), left = LIMIT - used
      if (document.visibilityState !== 'hidden') used += Math.min(0.3, (now - last) / 1000)
      last = now
      if (bar.current) { bar.current.style.transform = `scaleX(${Math.max(0, left / LIMIT)})`; bar.current.classList.toggle('low', left < 10) }
      if (left < told && left > 0) { told--; sound.play('tick') }
      if (left <= 0) { clearInterval(id); end.current() }
    }, 100)
    return () => clearInterval(id)
  }, [sound])
  return <div className="clock" aria-hidden="true"><i ref={bar} /></div>
}
const GLASS = 'M3 1h8v2H3zM3 11h8v2H3zM4 3h1v2H4zM9 3h1v2H9zM5 5h1v1H5zM8 5h1v1H8zM6 6h2v2H6zM5 8h1v1H5zM8 8h1v1H8zM4 9h1v2H4zM9 9h1v2H9zM6 9h2v2H6z', SLASH = 'M1 1h2v1H1zM3 2h1v1H3zM4 3h1v1H4zM5 4h1v1H5zM6 5h1v1H6zM7 6h1v1H7zM8 7h1v1H8zM9 8h1v1H9zM10 9h1v1h-1zM11 10h1v1h-1zM12 11h1v2h-1z'
function ClockButton({ on, press }: { on: boolean; press: () => void }) {
  const says = `Timer: ${on ? 'on' : 'off'}`
  return <button type="button" className={`sound glass ${on ? '' : 'off'}`} aria-label={says} title={says} onClick={press}><svg viewBox="0 0 14 14" width="28" height="28" aria-hidden="true" fill="currentColor"><path d={on ? GLASS : `${GLASS} ${SLASH}`} /></svg></button>
}

/** What really happened, on one screen: a picture and a line for each part, then the sources. */
export function Told({ story, picks, button, onNext }: { story: StoryFile; picks: number[]; button: { says: string; small?: string }; onNext: () => void }) {
  const pics = useMemo(() => { const art = artBox(story.drawings); return story.told.map((t) => still(t.pic, t.x, t.y ?? -42, art)) }, [story])
  const n = matched(story, picks)
  return (
    <section className="full" aria-label="The full story">
      <div className="head"><h2>{story.end.find(([k]) => n <= k)![1]}</h2><p>You matched {story.match} {n} out of 5 times.</p></div>
      <ol className="told">{story.told.map((t, i) => <li key={t.text}><img src={pics[i]} alt="" /><span>{t.text.split('*').map((x, j) => (j % 2 ? <strong key={x}>{x}</strong> : x))}</span></li>)}</ol>
      <p className="src">Sources: {story.sources.map(({ title, url }, i) => <span key={url}>{i ? ', ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{title}</a></span>)}</p>
      <button type="button" className="btn" onClick={onNext}>{button.says}{button.small && <small>{button.small}</small>}</button>
    </section>
  )
}

interface Props { story: StoryFile; sound: StorySound; picks: number[]; onPick: (picks: number[]) => void; button: { says: string; small?: string }; onNext: () => void }
/** One story: the first page, five choices with a scene after each, and the full news. `picks` is where the player left it. */
export function StoryPlay({ story, sound, picks, onPick, button, onNext }: Props) {
  const { start, moments } = story, last = moments.length
  const view = useRef<HTMLCanvasElement>(null), show = useRef<Show | null>(null), from = useRef(picks)
  const [at, setAt] = useState(picks.length || -1), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [mine, setMine] = useState<number | null>(null), [timed, setTimed] = useState(clockSaved)
  const pics = useMemo(() => cardPics(moments, artBox(story.drawings)), [story, moments])
  const done = at === last, step = moments[at]
  useEffect(() => {
    const s = stage(view.current!, story, sound, setNote)
    show.current = s
    if (from.current.length) void s.jump(from.current.length + 1)
    return () => s.destroy()
  }, [story, sound])
  /** The song a scene plays over. It goes on while the player reads the next choice. */
  const song = (scene: number) => (scene ? moments[scene - 1].music : (start.then ?? start.music))
  const [now, setNow] = useState(picks.length ? picks.length : -1)
  useEffect(() => { sound.mood(done || now < 0 ? start.music : now ? moments[now - 1].music : (start.then ?? start.music)) }, [now, done, sound, start, moments])
  useEffect(() => { sound.scene(busy || at < 0 || done) }, [busy, at, done, sound])

  async function go(scene: number, line: string, first = '') {
    const s = show.current!
    setBusy(true)
    if (first) { setNote(first); await s.wait(READ_MS) }
    setNote(line); sound.mood(song(scene)); setNow(scene)
    await s.run(scene)
    if (show.current !== s) return // the player has left this story
    setAt(scene); setMine(null); setBusy(false)
  }
  const pick = (i: number) => { setMine(i); onPick([...picks, i]) }
  const choose = (i: number) => {
    if (busy) return
    const hit = i === step.real, after = hit || step.plain ? step.reply : `But ${step.reply[0].toLowerCase()}${step.reply.slice(1)}`
    pick(i); void go(at + 1, after, hit ? '' : step.other)
  }
  const late = () => { if (busy) return; sound.play('late'); pick(-1); void go(at + 1, step.reply, 'Too slow! The story goes on without you.') }
  const setClock = () => { try { localStorage.setItem(CLOCK, timed ? 'off' : 'on') } catch { /* blocked: it lasts until the page closes */ } setTimed(!timed) }
  const showing = note !== step?.other && !note.startsWith('Too slow')
  return (
    <div className="tale" onPointerDown={() => busy && show.current!.hurry()}>
      <canvas ref={view} aria-hidden="true" />
      <div className="app">
        <div className="top">
          <ol className="steps" aria-label={`Step ${Math.max(1, Math.min(at + 1, last))} of ${last}`} hidden={at < 0 && !busy}>{moments.map((m, i) => <li key={m.say} className={i < picks.length ? 'past' : i === at ? 'now' : ''} />)}</ol>
          <i />
          {at < 0 && !busy && <ClockButton on={timed} press={setClock} />}
          <SoundButtons sound={sound} />
        </div>
        {!done && <main className="say" aria-live="polite" key={busy ? `n${note}` : `s${at}`}>
          {busy ? note && <p>{note}</p> : at < 0 ? <><h1>{start.say}</h1><p>True story. What would you do?</p></> : <><h1>{step.say}</h1>{step.ask && <p>{step.ask}</p>}</>}
        </main>}
        {!busy && at < 0 && <div className="foot"><button type="button" className="btn" onClick={() => void go(0, '')}>{start.go}</button></div>}
        {step && <div className={`foot two${mine === null ? '' : ' wait'}`} key={`f${at}`}>
          {timed && mine === null && !busy && <Clock sound={sound} over={late} />}
          {step.choices.map((c, i) => {
            const real = i === step.real && showing
            return (
              <button type="button" key={c} aria-disabled={mine !== null} data-quiet={mine === null ? undefined : ''} className={mine === null ? '' : `${i === mine ? 'mine' : ''} ${real ? 'real' : ''}`} onClick={() => choose(i)}>
                <i style={{ backgroundImage: `url(${pics[at][i]})` }} /><span>{c}</span>
                {mine !== null && real && !step.secret ? <b>{i === mine ? 'You did the same' : 'Really happened'}</b> : i === mine && <em>You</em>}
              </button>
            )
          })}
        </div>}
        {done && !busy && <Told story={story} picks={picks} button={button} onNext={onNext} />}
      </div>
    </div>
  )
}
