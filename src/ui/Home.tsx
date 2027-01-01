import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { matched, type Picks } from '../story/load'
import { artBox } from '../story/things'
import type { StorySound } from '../story/tune'
import type { Snap, StoryFile } from '../story/types'
import { backdrop, still } from '../story/world'
import { useLang } from './lang'
import { TopButtons } from './SoundButton'
import { Told } from './StoryPlay'

/** The street before the day's stories, and the same street at night when they are played. */
const DAY: Snap = { place: 'street', people: [{ id: 'press', look: 'press1', pose: 'mic', face: 1, x: -18 }, { id: 'you', look: 'me', pose: 'talk', face: -1, x: 18 }] }
const NIGHT: Snap = { place: 'street', dials: { night: 0.6 }, people: [{ id: 'nani', look: 'grandmother', pose: 'talk', face: 1, x: -16 }, { id: 'you', look: 'me', pose: 'stand', face: -1, x: 16 }] }

/** A pixel street with its ground at the top of whatever stands below it. */
export function Street({ night, below }: { night?: boolean; below: string }) {
  const view = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const paint = () => { const low = document.querySelector(below); if (view.current && low) backdrop(view.current, night ? NIGHT : DAY, low.getBoundingClientRect().height) }
    paint(); void document.fonts?.ready.then(paint)
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(paint), low = document.querySelector(below)
    if (watch && low) watch.observe(low)
    addEventListener('resize', paint)
    return () => { watch?.disconnect(); removeEventListener('resize', paint) }
  }, [night, below])
  return <canvas ref={view} aria-hidden="true" />
}

interface Props { stories: StoryFile[]; sound: StorySound; /** What was picked on this device. */ picks: Picks; /** Right answers in each story, or null when only another device knows. */ scores: (number | null)[]; /** Every story of the day is played. */ over: boolean
  onPlay?: () => void; /** Opens the score page, when this device has it. */ onResult?: () => void; /** Tomorrow, the countdown and the streak. */ foot?: ReactNode; /** The account panel, and the words that open it. */ door?: ReactNode; doorWords?: string }
/** The first screen of someone who knows the game: today's stories to play, or, once played, the result, the stories to read again, and what comes next. */
export function Home({ stories, sound, picks, scores, over, onPlay, onResult, foot, door, doorWords }: Props) {
  const { w: all, t, show, look } = useLang(), w = stories.length === 1 ? { ...all, ...all.one } : all, [reading, setReading] = useState<number | null>(null), [account, setAccount] = useState(false)
  const pics = useMemo(() => stories.map((s) => still(s.start.snap, -27, -42, artBox(s.drawings))), [stories])
  useEffect(() => { sound.mood('village') }, [sound])
  if (reading !== null) return <div className="tale"><div className="app"><Told story={stories[reading]} picks={picks[stories[reading].id]} score={scores[reading]} button={{ says: t.back }} onNext={() => setReading(null)} /></div></div>
  const known = scores.every((n) => n !== null), sum = scores.reduce<number>((a, n) => a + (n ?? 0), 0), begun = !over && stories.some((s) => picks[s.id]?.length)
  const name = (s: StoryFile) => show(s.about[0].toUpperCase() + s.about.slice(1))
  return (
    <div className="tale"><div className="app">
      <Street night={over} below=".homepage .low" />
      <main className="homepage" aria-label={over ? w.once : w.today} lang={look === 'hi' ? 'hi-Deva' : undefined}>
        <h1>Under the Rock</h1>
        <div className="top"><i /><TopButtons sound={sound} /></div>
        <div className="low">
          {account ? <>{door}<button type="button" className="btn plain" onClick={() => setAccount(false)}>{w.back}</button></> : <>
            <div className="head"><h2>{over ? w.once : w.today}</h2><p>{!over ? w.inside : known ? w.sum(sum, stories.length * 5) : w.elsewhere}</p></div>
            <ul className={`cards n${stories.length}`} aria-label={over ? w.reread : w.today}>{stories.map((s, i) => {
              const n = scores[i], done = over || picks[s.id]?.length === s.moments.length
              const inner = <><img src={pics[i]} alt="" /><span>{name(s)}{done && <small>{over && <em>{w.read}</em>}{n !== null && <b>{w.of5(n)}</b>}</small>}</span></>
              return <li key={s.id}>{over ? <button type="button" onClick={() => setReading(i)}>{inner}</button> : <div>{inner}</div>}</li>
            })}</ul>
            {foot}
            <div className="ends">
              {!over && <button type="button" className="btn" onClick={onPlay}>{begun ? w.goOn : w.play}</button>}
              {over && onResult && <button type="button" className="btn" onClick={onResult}>{w.result}</button>}
              {door && <button type="button" className="account" onClick={() => setAccount(true)}>{doorWords}</button>}
            </div>
          </>}
        </div>
      </main>
    </div></div>
  )
}
/** How many were right in each story, from the picks on this device. */
export const scoresOf = (stories: StoryFile[], picks: Picks): (number | null)[] => stories.map((s) => (picks[s.id]?.length === s.moments.length ? matched(s, picks[s.id]) : null))
