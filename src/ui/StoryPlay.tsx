import { useEffect, useMemo, useRef, useState } from 'react'
import { hurry, invite, opener, pace, react } from '../story/host'
import { cardPics } from '../story/pics'
import { stage, type Show } from '../story/stage'
import { artBox } from '../story/things'
import { matched } from '../story/load'
import type { StorySound } from '../story/tune'
import type { Beat, Moment, StoryFile } from '../story/types'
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
function Clock({ sound, over, soon, reading }: { /** The choice is still being read aloud, so the time hasn't begun. */ reading: () => boolean; sound: StorySound; over: () => void; /** Ten seconds are left. */ soon: () => void }) {
  const bar = useRef<HTMLElement>(null), end = useRef(over), near = useRef(soon), read = useRef(reading)
  useEffect(() => { end.current = over; near.current = soon; read.current = reading })
  useEffect(() => {
    let used = 0, last = performance.now(), told = 4, warned = false
    const id = setInterval(() => {
      const now = performance.now(), left = LIMIT - used
      if (document.visibilityState !== 'hidden' && !read.current()) used += Math.min(0.3, (now - last) / 1000)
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
const TALK = 'M1 2h12v8H7v1H6v1H5v1H4v-3H1zM3 4v1h8V4zM3 7v1h6V7z'
/** During a story: the narrator on or off. On the first page the same switch has its name on it. */
function VoiceButton() {
  const { t, aloud, setAloud } = useLang(), says = `${t.aloud}: ${aloud ? t.on : t.off}`
  return <button type="button" className={`sound glass ${aloud ? '' : 'off'}`} aria-label={says} title={says} data-quiet onClick={() => setAloud(!aloud)}><svg viewBox="0 0 14 14" width="28" height="28" aria-hidden="true" fill="currentColor" fillRule="evenodd"><path d={TALK} />{!aloud && <path d={SLASH} />}</svg></button>
}
function ClockButton({ on, press }: { on: boolean; press: () => void }) {
  const { t } = useLang(), says = `${t.timer}: ${on ? t.on : t.off}`
  return <button type="button" className={`sound glass ${on ? '' : 'off'}`} aria-label={says} title={says} onClick={press}><svg viewBox="0 0 14 14" width="28" height="28" aria-hidden="true" fill="currentColor"><path d={on ? GLASS : `${GLASS} ${SLASH}`} /></svg></button>
}

/** What really happened, on one screen: a picture and a line for each part, then the sources. */
export function Told({ story, picks, button, onNext }: { story: StoryFile; picks: number[]; button: { says: string; small?: string }; onNext: () => void }) {
  const pics = useMemo(() => { const art = artBox(story.drawings); return story.told.map((t) => still(t.pic, t.x, t.y ?? -42, art)) }, [story])
  const { t: w, tell, prepare, lang } = useLang(), n = matched(story, picks), head = story.end.find(([k]) => n <= k)![1]
  useEffect(() => { const lines = [head, invite(n, lang), ...story.told.map((t) => t.text), button.says]; prepare(lines); void tell(...lines); return hush }, [story, tell, prepare, head, n, lang, button.says])
  const press = useSaidChoice(button.says, button.says) === 0
  return (
    <section className="full" aria-label={w.full}>
      <div className="head"><h2><Said line={head} /></h2><p>{w.matched(story.match, n)}</p></div>
      <ol className="told">{story.told.map((t, i) => <li key={t.text}><img src={pics[i]} alt="" /><span><Said line={t.text} /></span></li>)}</ol>
      <p className="src">{w.sources}: {story.sources.map(({ title, url }, i) => <span key={url}>{i ? ', ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{title}</a></span>)}</p>
      <button type="button" className={`btn${press ? ' said' : ''}`} onClick={onNext}>{button.says}{button.small && <small>{button.small}</small>}</button>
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
  const { t, tell, prepare, lang, aloud } = useLang(), open = hello ?? opener(!later, lang)
  const pics = useMemo(() => cardPics(moments, artBox(story.drawings)), [story, moments])
  /** A line in the middle of a scene waits until the line before it has been said. */
  const talk = useRef(Promise.resolve()), between = useRef<(line: string) => void>(setNote), reading = useRef(false), asked = useRef(0), paced = useRef(false)
  useEffect(() => { between.current = (line) => { talk.current = talk.current.then(() => { setNote(line); return tell(line) }) } })
  const done = at === last, step = moments[at]
  // The first story of a day says where to press. After that the player knows, so only the button's own words are read.
  const full = t.press(start.go), how = !later && canRead([full], lang) ? full : start.go, press = useSaidChoice(how, how) === 0
  const said = useSaidChoice(step ? choiceLine(step, t) : '', step?.choices[0] ?? '')
  useEffect(() => {
    const s = stage(view.current!, story, sound, (line) => between.current(line))
    show.current = s
    if (from.current.length) void s.jump(from.current.length + 1)
    return () => s.destroy()
  }, [story, sound])
  /** The song a scene plays over. It goes on while the player reads the next choice. */
  const song = (scene: number) => (scene ? moments[scene - 1].music : (start.then ?? start.music))
  const [now, setNow] = useState(picks.length ? picks.length : -1)
  useEffect(() => { sound.mood(done || now < 0 ? start.music : now ? moments[now - 1].music : (start.then ?? start.music)) }, [now, done, sound, start, moments])
  useEffect(() => { sound.scene(busy || at < 0 || done) }, [busy, at, done, sound])

  const [waits, setWaits] = useState(() => !sound.awake())
  useEffect(() => {
    if (busy || done) return
    if (at < 0) {
      const begin = () => { setWaits(false); void tell(canRead([open], lang) ? open : t.true, start.say, how) }
      if (sound.awake()) { begin(); return }
      // A browser plays nothing before the first tap, so the first tap anywhere starts the narrator.
      const first = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('.btn'))) begin() }
      document.addEventListener('click', first, { once: true })
      return () => document.removeEventListener('click', first)
    }
    const { say, ask } = moments[at]
    let mine = true
    reading.current = true; asked.current = Infinity
    void tell(say, ask, choiceLine(moments[at], t)).then(() => { if (mine) { reading.current = false; asked.current = performance.now() } })
    return () => { mine = false }
  }, [at, busy, done, start, moments, tell, t, open, how, lang, sound]) // no hush here: by the time it ran, the next line would have begun
  useEffect(() => hush, [])
  // What may be said next is fetched early, so a voice begins together with its picture.
  useEffect(() => {
    if (done) return
    const ask = (m: Moment | undefined) => (m ? [m.say, m.ask ?? '', choiceLine(m, t)] : [])
    if (at < 0) { prepare([open, t.true, start.say, how, ...ask(moments[0])]); return }
    const reals = moments.map((m) => m.real), can = (l: string) => canRead([l], lang), m = moments[at]
    prepare([...ask(m), m.other, m.reply, t.slow, ...[0, 1].flatMap((i) => { const p = [...picks.slice(0, at), i]; return [react(p, reals, story.id, lang, can), pace(0, p, reals, story.id, lang, can) ?? '', pace(1e6, p, reals, story.id, lang, can) ?? ''] }), ...ask(moments[at + 1])])
  }, [at, done, how, moments, open, picks, prepare, start, story, t, lang])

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
    const speaks = !!answer && aloud && sound.awake() && canRead([answer], lang)
    if (speaks) { // the narrator answers first, over a still picture. Then the scene and its line begin together
      setHost(''); setWay(''); setNote(answer)
      await Promise.all([tell(answer), s.wait(700)])
      if (gone()) return
    }
    talk.current = Promise.resolve()
    setNote(line); setWay(line && !hidden ? 'real' : ''); sound.mood(song(scene)); setNow(scene)
    if (line) talk.current = tell(line)
    await Promise.all([s.run(scene), line && s.wait(readMs(speaks ? line : answer + line))])
    await talk.current
    if (gone()) return
    if (hidden) { setWay('real'); await s.wait(SHOWN_MS); if (gone()) return }
    setAt(scene); setMine(null); setWay(''); setBusy(false)
  }
  const pick = (i: number) => { setMine(i); onPick([...picks, i]) }
  const choose = (i: number) => {
    if (busy) return
    const now = [...picks, i], reals = moments.map((m) => m.real), can = aloud ? (l: string) => canRead([l], lang) : undefined
    // Without the voice, the time to read the choices is part of the answer, so only a slow one is noticed. Once in a story is enough.
    const noticed = paced.current || step.secret ? undefined : pace(aloud ? Math.max(0, performance.now() - asked.current) : Math.max(3000, performance.now() - asked.current), now, reals, story.id, lang, can)
    if (noticed) paced.current = true
    pick(i); void go(at + 1, step.reply, i === step.real ? '' : step.other, step.secret ? undefined : (step.wrong ?? []), step.secret, step.secret ? '' : noticed ?? react(now, reals, story.id, lang, can))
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
          {at < 0 && !busy ? <ClockButton on={timed} press={setClock} /> : canRead([start.say], lang) && <VoiceButton />}
          <SoundButtons sound={sound} />
        </div>
        {!done && <main className="say" aria-live="polite" key={busy ? `n${note}` : `s${at}`}>
          {busy ? note && <div className="words">{way && <small className={way}>{way === 'yours' ? t.yours : host ? <Said line={host} /> : mine === step?.real ? t.same : t.real}</small>}<p><Said line={note} /></p></div> : at < 0 ? <div className="words"><small className="real"><Said line={open} /></small><h1><Said line={start.say} /></h1></div> : <div className="words"><h1><Said line={step.say} /></h1>{step.ask && <p><Said line={step.ask} /></p>}</div>}
        </main>}
        {!busy && at < 0 && <div className="foot"><LangButtons lines={[t.true, start.say]} waits={waits} /><button type="button" className={`btn${press ? ' said' : ''}`} onClick={() => { hush(); void go(0, '') }}>{start.go}</button></div>}
        {step && <div className={`foot two${busy ? ' wait' : ''}${way === 'real' ? ` to${step.real}` : ''}`} key={`f${at}`}>
          {timed && mine === null && !busy && <Clock sound={sound} over={late} soon={soon} reading={() => reading.current} />}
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
