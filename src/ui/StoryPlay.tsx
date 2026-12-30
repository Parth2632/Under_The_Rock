import { useEffect, useMemo, useRef, useState } from 'react'
import { hurry, invite, opener, react } from '../story/host'
import { cardPics } from '../story/pics'
import { stage, type Show } from '../story/stage'
import { artBox } from '../story/things'
import { matched } from '../story/trial'
import type { StorySound } from '../story/tune'
import type { Beat, StoryFile } from '../story/types'
import { canRead, choiceLine, hush } from '../story/voice'
import { still } from '../story/world'
import { LangButtons, Said, useLang, useSaidChoice } from './lang'
import { SoundButtons } from './SoundButton'

/** Seconds for each choice. When they run out nothing is lost: the story goes the way it really went. */
const LIMIT = 45, CLOCK = 'utr:story-clock', SHOWN_MS = 1500
/** Time to read a line without hurrying. A tap still moves on. */
const readMs = (line: string) => Math.min(7500, 1500 + line.length * 75)
const clockSaved = () => { try { return localStorage.getItem(CLOCK) !== 'off' } catch { return true } }
/** Sand running out above the choices. It waits while the page is hidden. */
function Clock({ sound, over, soon }: { sound: StorySound; over: () => void; /** Ten seconds are left. */ soon: () => void }) {
  const bar = useRef<HTMLElement>(null), end = useRef(over), near = useRef(soon)
  useEffect(() => { end.current = over; near.current = soon })
  useEffect(() => {
    let used = 0, last = performance.now(), told = 4, warned = false
    const id = setInterval(() => {
      const now = performance.now(), left = LIMIT - used
      if (document.visibilityState !== 'hidden') used += Math.min(0.3, (now - last) / 1000)
      last = now
      if (bar.current) { bar.current.style.transform = `scaleX(${Math.max(0, left / LIMIT)})`; bar.current.classList.toggle('low', left < 10) }
      if (left < 10 && !warned) { warned = true; near.current() }
      if (left < told && left > 0) { told--; sound.play('tick') }
      if (left <= 0) { clearInterval(id); end.current() }
    }, 100)
    return () => clearInterval(id)
  }, [sound])
  return <div className="clock" aria-hidden="true"><i ref={bar} /></div>
}
const GLASS = 'M3 1h8v2H3zM3 11h8v2H3zM4 3h1v2H4zM9 3h1v2H9zM5 5h1v1H5zM8 5h1v1H8zM6 6h2v2H6zM5 8h1v1H5zM8 8h1v1H8zM4 9h1v2H4zM9 9h1v2H9zM6 9h2v2H6z', SLASH = 'M1 1h2v1H1zM3 2h1v1H3zM4 3h1v1H4zM5 4h1v1H5zM6 5h1v1H6zM7 6h1v1H7zM8 7h1v1H8zM9 8h1v1H9zM10 9h1v1h-1zM11 10h1v1h-1zM12 11h1v2h-1z'
function ClockButton({ on, press }: { on: boolean; press: () => void }) {
  const { t } = useLang(), says = `${t.timer}: ${on ? t.on : t.off}`
  return <button type="button" className={`sound glass ${on ? '' : 'off'}`} aria-label={says} title={says} onClick={press}><svg viewBox="0 0 14 14" width="28" height="28" aria-hidden="true" fill="currentColor"><path d={on ? GLASS : `${GLASS} ${SLASH}`} /></svg></button>
}

/** What really happened, on one screen: a picture and a line for each part, then the sources. */
export function Told({ story, picks, button, onNext }: { story: StoryFile; picks: number[]; button: { says: string; small?: string }; onNext: () => void }) {
  const pics = useMemo(() => { const art = artBox(story.drawings); return story.told.map((t) => still(t.pic, t.x, t.y ?? -42, art)) }, [story])
  const { t: w, tell, lang } = useLang(), n = matched(story, picks), head = story.end.find(([k]) => n <= k)![1]
  useEffect(() => { void tell(head, invite(n, lang), ...story.told.map((t) => t.text)); return hush }, [story, tell, head, n, lang])
  return (
    <section className="full" aria-label={w.full}>
      <div className="head"><h2><Said line={head} /></h2><p>{w.matched(story.match, n)}</p></div>
      <ol className="told">{story.told.map((t, i) => <li key={t.text}><img src={pics[i]} alt="" /><span><Said line={t.text} /></span></li>)}</ol>
      <p className="src">{w.sources}: {story.sources.map(({ title, url }, i) => <span key={url}>{i ? ', ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{title}</a></span>)}</p>
      <button type="button" className="btn" onClick={onNext}>{button.says}{button.small && <small>{button.small}</small>}</button>
    </section>
  )
}

interface Props { story: StoryFile; sound: StorySound; picks: number[]; onPick: (picks: number[]) => void; button: { says: string; small?: string }; onNext: () => void; /** Said on the first page to someone who played yesterday. */ hello?: string; /** Another story came before this one today. */ later?: boolean }
/** One story: the first page, five choices with a scene after each, and the full news. `picks` is where the player left it. */
export function StoryPlay({ story, sound, picks, onPick, button, onNext, hello, later }: Props) {
  const { start, moments } = story, last = moments.length
  const view = useRef<HTMLCanvasElement>(null), show = useRef<Show | null>(null), from = useRef(picks)
  const [at, setAt] = useState(picks.length || -1), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [mine, setMine] = useState<number | null>(null), [host, setHost] = useState(''), [timed, setTimed] = useState(clockSaved)
  /** Whose way the scene shows: the player's, or the real one. */
  const [way, setWay] = useState<'' | 'yours' | 'real'>('')
  const { t, tell, lang, aloud } = useLang(), open = hello ?? opener(!later, lang)
  const pics = useMemo(() => cardPics(moments, artBox(story.drawings)), [story, moments])
  const done = at === last, step = moments[at]
  const said = useSaidChoice(step ? choiceLine(step, t) : '', step?.choices[0] ?? '')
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

  useEffect(() => { 
    if (busy || done) return
    if (at < 0) { void tell(canRead([open], lang) ? open : t.true, start.say); return }
    const { say, ask } = moments[at]
    void tell(say, ask, choiceLine(moments[at], t))
  }, [at, busy, done, start, moments, tell, t, open, lang]) // no hush here: by the time it ran, the next line would have begun
  useEffect(() => hush, [])

  /** Plays a scene. `first` is a line to show before it, with the silly scene of a choice that never happened. */
  async function go(scene: number, line: string, first = '', wrong?: Beat[], hidden = false, answer = '') {
    const s = show.current!, gone = () => show.current !== s // the player has left this story
    hush(); setBusy(true); setHost(answer)
    if (first) {
      setNote(first); setWay(wrong ? 'yours' : '')
      await Promise.all([wrong && s.play(wrong), s.wait(readMs(first)), tell(first)])
      if (gone()) return
      await s.jump(scene) // back to where it was
    }
    setNote(line); setWay(line && !hidden ? 'real' : ''); sound.mood(song(scene)); setNow(scene)
    await Promise.all([s.run(scene), line && s.wait(readMs(answer + line)), line && tell(answer || undefined, line)])
    if (gone()) return
    if (hidden) { setWay('real'); await s.wait(SHOWN_MS); if (gone()) return }
    setAt(scene); setMine(null); setWay(''); setBusy(false)
  }
  const pick = (i: number) => { setMine(i); onPick([...picks, i]) }
  const choose = (i: number) => {
    if (busy) return
    pick(i); void go(at + 1, step.reply, i === step.real ? '' : step.other, step.secret ? undefined : (step.wrong ?? []), step.secret, step.secret ? '' : react([...picks, i], moments.map((m) => m.real), story.id, lang, aloud ? (l) => canRead([l], lang) : undefined))
  }
  const late = () => { if (busy) return; sound.play('late'); pick(-1); void go(at + 1, step.reply, t.slow, undefined, step.secret) }
  const warned = useRef(false)
  /** Once in a story: the narrator says it, or a soft bell rings when nothing is read aloud. */
  const soon = () => { if (warned.current || busy) return; warned.current = true; const line = aloud ? hurry(story.id, lang, (l) => canRead([l], lang)) : undefined; if (line) void tell(line); else sound.play('lock') }
  const setClock = () => { try { localStorage.setItem(CLOCK, timed ? 'off' : 'on') } catch { /* blocked: it lasts until the page closes */ } setTimed(!timed) }
  return (
    <div className="tale" onPointerDown={() => { if (busy) { hush(); show.current!.hurry() } }}>
      <canvas ref={view} aria-hidden="true" />
      {way === 'yours' && <div className="dream" aria-hidden="true" />}
      <div className="app">
        <div className="top">
          <ol className="steps" aria-label={t.step(Math.max(1, Math.min(at + 1, last)), last)} hidden={at < 0 && !busy}>{moments.map((m, i) => <li key={m.say} className={i < picks.length ? 'past' : i === at ? 'now' : ''} />)}</ol>
          <i />
          {at < 0 && !busy && <ClockButton on={timed} press={setClock} />}
          <SoundButtons sound={sound} />
        </div>
        {!done && <main className="say" aria-live="polite" key={busy ? `n${note}` : `s${at}`}>
          {busy ? note && <div className="words">{way && <small className={way}>{way === 'yours' ? t.yours : host ? <Said line={host} /> : mine === step?.real ? t.same : t.real}</small>}<p><Said line={note} /></p></div> : at < 0 ? <div className="words"><small className="real"><Said line={open} /></small><h1><Said line={start.say} /></h1></div> : <div className="words"><h1><Said line={step.say} /></h1>{step.ask && <p><Said line={step.ask} /></p>}</div>}
        </main>}
        {!busy && at < 0 && <div className="foot"><LangButtons lines={[t.true, start.say]} /><button type="button" className="btn" onClick={() => { hush(); void go(0, '') }}>{start.go}</button></div>}
        {step && <div className={`foot two${busy ? ' wait' : ''}${way === 'real' ? ` to${step.real}` : ''}`} key={`f${at}`}>
          {timed && mine === null && !busy && <Clock sound={sound} over={late} soon={soon} />}
          {step.choices.map((c, i) => {
            const real = i === step.real && way === 'real'
            return (
              <button type="button" key={c} aria-disabled={busy} data-quiet={busy ? '' : undefined} className={!busy ? (said === i ? 'said' : '') : `${i === mine ? 'mine' : ''} ${real ? 'real' : ''}`} onClick={() => choose(i)}>
                <i style={{ backgroundImage: `url(${pics[at][i]})` }} /><span>{c}</span>
                {i === mine && <em>{t.you}</em>}
              </button>
            )
          })}
        </div>}
        {done && !busy && <Told story={story} picks={picks} button={button} onNext={onNext} />}
      </div>
    </div>
  )
}
