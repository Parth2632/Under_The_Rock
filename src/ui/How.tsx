import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { HOST } from '../story/host'
import type { StorySound } from '../story/tune'
import type { Snap } from '../story/types'
import { hush } from '../story/voice'
import { still } from '../story/world'
import { LangButtons, Said, useLang } from './lang'
import { TopButtons } from './SoundButton'

/** One picture for each line: it was in the news, you choose, you hear the truth, you read it all. */
const PICS: Snap[] = [
  { place: 'street', people: [{ id: 'press', look: 'press1', pose: 'mic', face: 1, x: -16 }, { id: 'you', look: 'me', pose: 'talk', face: -1, x: 16 }] },
  { place: 'home', people: [{ id: 'you', look: 'me', pose: 'point', face: 1, x: -12 }], things: [{ id: 'cake', art: 'cake', x: 12 }] },
  { place: 'stage', people: [{ id: 'host', look: 'host', pose: 'announce', face: 1, x: 0 }] },
  { place: 'home', people: [{ id: 'nani', look: 'grandmother', pose: 'cheer', face: 1, x: -14 }], things: [{ id: 'tv', art: 'television', x: 14, on: true }] },
]
/** How the game works: four pictures, four lines, all read aloud. */
export function How({ button, onDone, waits, first, below }: { button: string; onDone: () => void; waits?: boolean; /** Small, under the button. */ below?: ReactNode; /** Shown before a new player's first story, where the language is chosen too. */ first?: boolean }) {
  const { lang, tell, prepare } = useLang(), [title, ...lines] = HOST[lang].how, pics = useMemo(() => PICS.map((p) => still(p, -27, -42)), [])
  useEffect(() => { const all = HOST[lang].how; prepare(all); if (!waits) void tell(...all); return hush }, [lang, tell, prepare, waits])
  return (
    <section className="full how">
      <div className="head"><h2><Said line={title} /></h2></div>
      <ol className="told">{lines.map((l, i) => <li key={i}><img src={pics[i]} alt="" /><span><Said line={l} /></span></li>)}</ol>
      {first && <LangButtons waits={waits} />}
      <button type="button" className="btn" onClick={onDone}>{button}</button>
      {below}
    </section>
  )
}
const SEEN = 'utr:how'
/** Has this device been shown how the game works? */
export const sawHow = (): boolean => { try { return localStorage.getItem(SEEN) === '1' } catch { return false } }
export const markHow = (): void => { try { localStorage.setItem(SEEN, '1') } catch { /* blocked: it is shown again next time */ } }
/** The first screen, once for everybody. */
export function Hello({ sound, onDone, door, doorWords }: { sound: StorySound; onDone: () => void; /** The way in for someone who already plays on another device. */ door?: ReactNode; doorWords?: string }) {
  const { w, aloud } = useLang(), [account, setAccount] = useState(false), [asleep, setAsleep] = useState(() => !sound.awake())
  useEffect(() => {
    sound.mood('village')
    if (!asleep) return
    const wake = () => setAsleep(false) // a browser plays nothing before the first tap
    document.addEventListener('click', wake, { once: true })
    return () => document.removeEventListener('click', wake)
  }, [asleep, sound])
  return <div className="tale"><div className="app"><div className="top"><b className="brand">Under the Rock</b><i /><TopButtons sound={sound} /></div>{account ? <section className="full">{door}<button type="button" className="btn plain" onClick={() => setAccount(false)}>{w.back}</button></section> : <How first button={w.begin} waits={asleep && aloud} onDone={onDone} below={door && <button type="button" className="account" onClick={() => setAccount(true)}>{doorWords}</button>} />}</div></div>
}
