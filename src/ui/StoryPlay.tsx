import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { closing, HOST, hurry, invite, isYours, lead, opener, pace, react } from '../story/host'
import { cardPics } from '../story/pics'
import { stage, type Show } from '../story/stage'
import { artBox } from '../story/things'
import { matched } from '../story/load'
import type { StorySound } from '../story/tune'
import type { Beat, Moment, StoryFile } from '../story/types'
import { canRead, choiceLine, hush } from '../story/voice'
import { still } from '../story/world'
import { useAwake } from './awake'
import { LangButtons, Said, useLang, useSaidChoice } from './lang'
import { TopButtons } from './SoundButton'

/** Seconds for each choice. When they run out nothing is lost: the story goes the way it really went. */
const LIMIT = 45, SHOWN_MS = 1500
/** The smallest letters for the story's lines and answers, in pixels. */
const SMALLEST = 16
/** Makes letters smaller, one pixel at a time, until they fit. */
function shrink(lines: HTMLElement[], tight: () => boolean, least = SMALLEST): void {
  for (const l of lines) l.style.fontSize = ''
  for (let tries = 0; tries < 40 && tight(); tries++) { // it always ends, whatever the page does
    const big = lines.map((l) => [l, Number.parseFloat(getComputedStyle(l).fontSize)] as const).filter(([, px]) => px > least)
    if (!big.length) return
    for (const [l, px] of big) l.style.fontSize = `${Math.max(least, Math.floor(px - 1))}px`
  }
}
/** Time to read a line without hurrying. A tap still moves on. */
const readMs = (line: string) => Math.min(7500, 1500 + line.length * 75)
/** Rests, in milliseconds: between two of the narrator's lines, after a scene before the next question, and the longest wait for a voice that is still being fetched. */
const BREATH = 300, SETTLE = 550, LATE = 1500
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
/** One part of the full story. Its picture is marked while it is read. */
function Part({ line, pic }: { line: string; pic: string }) { return <li className={useSaidChoice(line, line) === 0 ? 'on' : undefined}><img src={pic} alt="" /><span><Said line={line} /></span></li> }
/** What really happened, on one screen: a picture and a line for each part, then the sources. */
export function Told({ story, picks = [], score, button, onNext }: { story: StoryFile; picks?: number[]; /** How many were right, when the picks are on another device. Null when nobody knows. */ score?: number | null; button: { says: string; small?: string }; onNext: () => void }) {
  const pics = useMemo(() => { const art = artBox(story.drawings); return story.told.map((t) => still(t.pic, t.x, t.y, art)) }, [story])
  const { t, w, show, tell, prepare, lang, look, aloud } = useLang(), close = closing(story.id, lang, aloud ? (l) => canRead([l], lang) : undefined), n = score ?? matched(story, picks), blank = score === null, head = blank ? t.full : story.end.find(([k]) => n <= k)![1]
  useEffect(() => { const lines = [...(blank ? [] : [head, invite(n, lang)]), ...story.told.map((t) => t.text), close, button.says]; prepare(lines); void tell(...lines); return hush }, [story, tell, prepare, head, n, blank, lang, close, button.says])
  const press = useSaidChoice(button.says, button.says) === 0
  // The news is written as large as the screen allows: it starts big, and shrinks until the page fits.
  const page = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const fit = () => { const all = page.current; if (all) shrink([...all.querySelectorAll<HTMLElement>('.told li')], () => all.scrollHeight > all.clientHeight, 12.5) }
    fit(); void document.fonts?.ready.then(fit)
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [story, look, n])
  return (
    <section className="full news" ref={page} aria-label={w.full}>
      <div className="head"><h2><Said line={head} /></h2>{!blank && <p>{w.matched(story.match, n)}</p>}</div>
      <ol className="told">{story.told.map((part, i) => <Part key={part.text} line={part.text} pic={pics[i]} />)}</ol>
      <p className="src"><Said line={close} /> {story.sources.map(({ title, url }, i) => <span key={url}>{i ? ', ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{title}</a></span>)}</p>
      <button type="button" className={`btn${press ? ' said' : ''}`} onClick={onNext}>{show(button.says)}{button.small && <small>{show(button.small)}</small>}</button>
    </section>
  )
}

interface Props { story: StoryFile; sound: StorySound; picks: number[]; onPick: (picks: number[]) => void; button: { says: string; small?: string }; onNext: () => void; /** Said on the first page to someone who played yesterday. */ hello?: string; /** Another story came before this one today. */ later?: boolean; /** How many were right in that story. */ before?: number; /** This player has never chosen anything yet. */ fresh?: boolean }
/** One story: the first page, five choices with a scene after each, and the full news. `picks` is where the player left it. */
export function StoryPlay({ story, sound, picks, onPick, button, onNext, hello, later, before, fresh }: Props) {
  const { start, moments } = story, last = moments.length
  useAwake()
  const view = useRef<HTMLCanvasElement>(null), show = useRef<Show | null>(null), from = useRef(picks)
  const [at, setAt] = useState(picks.length || -1), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [mine, setMine] = useState<number | null>(null), [host, setHost] = useState('')
  /** Whose way the scene shows: the player's, or the real one. */
  const [way, setWay] = useState<'' | 'yours' | 'real'>('')
  const { t, w, show: shown, tell, speak, prepare, lang, look, aloud, timed, sheet } = useLang(), open = hello ?? opener(!later, lang, before, aloud ? (l) => canRead([l], lang) : undefined)
  const pics = useMemo(() => cardPics(moments, artBox(story.drawings)), [story, moments])
  /** A line in the middle of a scene waits until the line before it has been said. */
  const talk = useRef(Promise.resolve()), between = useRef<(line: string) => void | Promise<void>>(setNote), reading = useRef(false), asked = useRef(0), paced = useRef(false)
  useEffect(() => { between.current = async (line) => { await talk.current; await show.current?.wait(BREATH); setNote(line); const now = aside(line); talk.current = now.over; await now.begun } })
  const done = at === last, step = moments[at], guide = fresh && at === 0 ? HOST[lang].guide[0] : undefined
  // Every story says where to press, for someone who only listens. Without that recording it reads the button's own words.
  const full = t.press(start.go), how = canRead([full], lang) ? full : start.go, press = useSaidChoice(how, how) === 0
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

  const words = useRef<HTMLElement>(null)
  // On a small phone, letters shrink until the lines cover nobody's face and every answer fits its card.
  useLayoutEffect(() => {
    const fit = () => {
      const all = words.current
      if (all) shrink([...all.querySelectorAll<HTMLElement>('.words h1, .words p')], () => all.scrollHeight > all.clientHeight)
      for (const b of document.querySelectorAll<HTMLElement>('.two button')) shrink([...b.querySelectorAll('span')], () => b.scrollHeight > b.clientHeight)
    }
    fit(); void document.fonts?.ready.then(fit)
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [at, busy, look, open, note])

  const [waits, setWaits] = useState(() => !sound.awake())
  useEffect(() => {
    if (busy || done || sheet) return
    if (at < 0) {
      const begin = () => { setWaits(false); void tell(canRead([open], lang) ? open : t.true, start.from ?? start.say, how) }
      if (sound.awake()) { begin(); return }
      // A browser plays nothing before the first tap, so the first tap anywhere starts the narrator.
      const first = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('.btn'))) begin() }
      document.addEventListener('click', first, { once: true })
      return () => document.removeEventListener('click', first)
    }
    const { say, ask } = moments[at]
    let mine = true
    reading.current = true; asked.current = Infinity
    void tell(say, ask, choiceLine(moments[at], t), guide).then(() => { if (mine) { reading.current = false; asked.current = performance.now() } })
    return () => { mine = false }
  }, [at, busy, done, start, moments, tell, t, open, how, lang, sound, sheet, guide]) // no hush here: by the time it ran, the next line would have begun
  useEffect(() => hush, [])
  // What may be said next is fetched early, so a voice begins together with its picture.
  useEffect(() => {
    if (done) return
    const ask = (m: Moment | undefined) => (m ? [m.say, m.ask ?? '', choiceLine(m, t)] : [])
    if (at < 0) { prepare([open, t.true, start.from ?? '', start.say, how, guide ?? '', ...ask(moments[0])]); return }
    const reals = moments.map((m) => m.real), can = (l: string) => canRead([l], lang), m = moments[at]
    prepare([...ask(m), t.truth(m.choices[m.real]), m.other, m.reply, t.slow, ...[0, 1].flatMap((i) => { const p = [...picks.slice(0, at), i]; return [lead(p, reals, story.id, lang, can, moments.map((x) => isYours(x.ask))) ?? '', react(p, reals, story.id, lang, can), pace(0, p, reals, story.id, lang, can) ?? '', pace(1e6, p, reals, story.id, lang, can) ?? ''] }), ...ask(moments[at + 1])])
  }, [at, done, guide, how, moments, open, picks, prepare, start, story, t, lang])

  /** Can this line be heard right now? */
  const heard = (l: string) => !!l && aloud && sound.awake() && canRead([l], lang)
  /** One line: `begun` comes when it can be heard, with its length in seconds. Without a voice it gives the player time to read instead, and the length is 0. */
  const aside = (line: string, time = readMs(line)): { begun: Promise<number>; over: Promise<void> } => {
    if (!heard(line)) return { begun: Promise.resolve(0), over: line ? show.current!.wait(time) : Promise.resolve() }
    let start!: (seconds: number) => void
    const begun = new Promise<number>((r) => { start = r }), over = speak(line, start).then(() => start(0))
    setTimeout(() => start(0), LATE)
    return { begun, over }
  }
  /** Plays a scene. `first` is a line to show before it, with the silly scene of a choice that never happened. */
  async function go(scene: number, line: string, first = '', wrong?: Beat[], hidden = false, answer = '', before = '', /** What is said after a hidden answer has been seen. Any other answer is named by its own line, so it isn't said twice. */ truth = '') {
    const s = show.current!, gone = () => show.current !== s // the player has left this story
    hush(); setBusy(true); setHost(answer)
    if (first) {
      if (heard(before)) { // "If it were up to you" comes first, over a still picture
        setNote(before); setWay('')
        await tell(before); await s.wait(BREATH)
        if (gone()) return
      }
      setNote(first); setWay(wrong ? 'yours' : '')
      const now = aside(first), long = await now.begun; talk.current = now.over
      await Promise.all([wrong && s.play(wrong, long), now.over])
      await talk.current; await s.wait(BREATH)
      if (gone()) return
      await s.jump(scene, !!wrong) // back to where it was
    }
    const speaks = heard(answer)
    if (speaks) { // the narrator answers first, over a still picture. Then the scene and its line begin together
      setHost(''); setWay(''); setNote(answer)
      await tell(answer); await s.wait(BREATH)
      if (gone()) return
    }
    const name = async () => { if (!heard(truth)) return; setHost(''); setWay('real'); setNote(truth); await tell(truth); await s.wait(BREATH) }
    setNote(line); setWay(line && scene && !hidden ? 'real' : ''); sound.mood(song(scene)); setNow(scene)
    const now = aside(line, readMs(speaks ? line : answer + line)), long = await now.begun; talk.current = now.over
    await s.run(scene, long)
    await talk.current
    if (gone()) return
    if (hidden) { setWay('real'); await s.wait(SHOWN_MS); if (gone()) return; await name(); if (gone()) return }
    else if (long) { await s.wait(SETTLE); if (gone()) return } // the last word is not cut off by the next question
    setAt(scene); setMine(null); setWay(''); setBusy(false)
  }
  const pick = (i: number) => { setMine(i); onPick([...picks, i]) }
  const choose = (i: number) => {
    if (busy) return
    const now = [...picks, i], reals = moments.map((m) => m.real), can = aloud ? (l: string) => canRead([l], lang) : undefined
    // Without the voice, the time to read the choices is part of the answer, so only a slow one is noticed. Once in a story is enough.
    const noticed = paced.current || step.secret ? undefined : pace(aloud ? Math.max(0, performance.now() - asked.current) : Math.max(3000, performance.now() - asked.current), now, reals, story.id, lang, can)
    if (noticed) paced.current = true
    pick(i); void go(at + 1, step.reply, i === step.real ? '' : step.other, step.secret ? undefined : (step.wrong ?? []), step.secret, step.secret ? '' : noticed ?? react(now, reals, story.id, lang, can), lead(now, reals, story.id, lang, can, moments.map((x) => isYours(x.ask))), !step.secret ? '' : i === step.real ? react(now, reals, story.id, lang, can) : t.truth(step.choices[step.real]))
  }
  const late = () => { if (busy) return; sound.play('late'); pick(-1); void go(at + 1, step.reply, t.slow, undefined, step.secret, '', '', step.secret ? t.truth(step.choices[step.real]) : '') }
  const warned = useRef(false)
  /** Once in a story: the narrator says it, or a soft bell rings when nothing is read aloud. */
  const soon = () => { if (warned.current || busy) return; warned.current = true; const line = aloud ? hurry(story.id, lang, (l) => canRead([l], lang)) : undefined; if (line) void tell(line); else sound.play('lock') }
  return (
    <div className="tale" onPointerDown={() => { if (busy) { hush(); show.current!.hurry() } }}>
      <canvas ref={view} aria-hidden="true" />
      {way === 'yours' && <div className="dream" aria-hidden="true" />}
      <div className="app">
        <div className="top">
          <ol className="steps" aria-label={w.step(Math.max(1, Math.min(at + 1, last)), last)} hidden={at < 0 && !busy}>{moments.map((m, i) => <li key={m.say} className={i < picks.length ? 'past' : i === at ? 'now' : ''} />)}</ol>
          <i />
          <TopButtons sound={sound} />
        </div>
        {!done && <main className="say" aria-live="polite" ref={words} key={busy ? `n${note}` : `s${at}`}>
          {busy ? note && <div className="words">{way && <small className={way}>{way === 'yours' ? w.yours : host ? <Said line={host} /> : mine === step?.real ? w.same : w.real}</small>}<p><Said line={note} /></p></div> : at < 0 ? <><small className="real first"><Said line={open} /></small><div className="words">{start.from ? <p className="from"><Said line={start.from} /></p> : <h1><Said line={start.say} /></h1>}</div></> : <div className="words"><h1><Said line={step.say} /></h1>{step.ask && <p><Said line={step.ask} /></p>}{guide && <small className="guide"><Said line={guide} /></small>}</div>}
        </main>}
        {!busy && at < 0 && <div className="foot">{!later && <LangButtons waits={waits && aloud} />}<button type="button" className={`btn${press ? ' said' : ''}`} onClick={() => void go(0, start.from ? start.say : '')}>{shown(start.go)}</button></div>}
        {step && <div className={`foot two${busy ? ' wait' : ''}${way === 'real' ? ` to${step.real}` : ''}`} key={`f${at}`}>
          {timed && mine === null && !busy && <Clock sound={sound} over={late} soon={soon} reading={() => reading.current || !!sheet} />}
          {step.choices.map((c, i) => {
            const real = i === step.real && way === 'real'
            return (
              <button type="button" key={c} aria-disabled={busy} data-quiet={busy ? '' : undefined} className={!busy ? (said === i ? 'said' : '') : `${i === mine ? 'mine' : ''} ${real ? 'real' : ''}`} onClick={() => choose(i)}>
                <i style={{ backgroundImage: `url(${pics[at][i]})` }} /><span>{shown(c)}</span>
                {i === mine && <em>{w.you}</em>}
                {real && i !== mine && <b>{w.right}</b>}
              </button>
            )
          })}
        </div>}
        {done && !busy && <Told story={story} picks={picks} button={button} onNext={onNext} />}
      </div>
    </div>
  )
}
