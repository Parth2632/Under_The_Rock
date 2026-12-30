import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { clipsFor, hush, plain, read, sayingNow, watchSaying } from '../story/voice'
import type { StorySound } from '../story/tune'
import { inLook, langOf, LOOKS_LIKE, SHOWN, WORDS, type Lang, type Look, type Words } from '../story/words'

const LANG = 'utr:lang', ALOUD = 'utr:aloud', CLOCK = 'utr:story-clock'
const saved = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, v: string) => { try { localStorage.setItem(key, v) } catch { /* blocked: it lasts until the page closes */ } }
interface Now {
  /** The language that is spoken. */ lang: Lang
  /** The letters on the screen. Hinglish is Hindi in English letters. */ look: Look; setLook: (l: Look) => void
  /** Words as they are said. */ t: Words
  /** The same words as they are shown. */ w: Words
  /** A line of a story as it is shown. */ show: (line: string) => string
  aloud: boolean; setAloud: (on: boolean) => void
  /** Whether each choice has a clock. */ timed: boolean; setTimed: (on: boolean) => void
  /** The page over the game. While it is open nothing is read and no time runs. */ sheet: null | 'settings' | 'how'; setSheet: (s: null | 'settings' | 'how') => void
  /** Reads a line, if the player asked for that. */ tell: (...lines: (string | undefined)[]) => Promise<void>
  /** Reads one line and tells when it can be heard, and how many seconds it takes. */ speak: (line: string, begun: (seconds: number) => void) => Promise<void>
  /** Fetches the recordings that may be needed next. */ prepare: (lines: string[]) => void
}
const nothing = () => {}, same = (line: string) => line
const Context = createContext<Now>({ lang: 'en', look: 'en', t: WORDS.en, w: WORDS.en, show: same, setLook: nothing, aloud: false, setAloud: nothing, timed: true, setTimed: nothing, sheet: null, setSheet: nothing, tell: async () => {}, speak: async () => {}, prepare: nothing })
export const useLang = (): Now => useContext(Context)
const TAG: Record<Look, string> = { en: 'en', hi: 'hi-Deva', roman: 'hi-Latn' }
/** What the player chose: language and letters, the narrator, the clock. All of it is remembered on this device. */
export function LangProvider({ children, sound }: { children: ReactNode; sound: StorySound }) {
  const [look, setLook] = useState<Look>(() => LOOKS_LIKE.find((l) => l === saved(LANG)) ?? 'en'), [aloud, setAloud] = useState(() => saved(ALOUD) !== 'off')
  const [timed, setTimed] = useState(() => saved(CLOCK) !== 'off'), [sheet, setSheet] = useState<Now['sheet']>(null), lang = langOf(look)
  useEffect(() => { document.documentElement.lang = TAG[look] }, [look])
  useEffect(() => hush, [])
  const talks = useRef(0), casual = useRef(look === 'roman')
  useEffect(() => { casual.current = look === 'roman' }, [look])
  // Only the voice's own settings make a new `tell`, so changing the letters from Hindi to Hinglish doesn't start the line again.
  const voice = useMemo<Pick<Now, 'tell' | 'speak' | 'prepare'>>(() => {
    const aloudNow = async (lines: string[], begun?: (seconds: number) => void) => {
      if (!aloud || !lines.length || sound.mode() === 'off') return
      const mine = ++talks.current
      sound.talk(true) // the music steps back while someone speaks
      await read(lines, lang, sound.speak, () => casual.current, begun)
      setTimeout(() => { if (mine === talks.current) sound.talk(false) }, 700) // not in the short rest before the next line
    }
    return {
    prepare: (lines) => { if (aloud) sound.ready(clipsFor(lines, lang, casual.current)) },
    tell: (...lines) => aloudNow(lines.filter((l) => l !== undefined).map(plain)),
    speak: (line, begun) => aloudNow([plain(line)], begun),
  } }, [lang, aloud, sound])
  const now = useMemo<Now>(() => ({
    ...voice, lang, look, t: WORDS[lang], w: SHOWN[look], show: (line) => inLook(line, look), aloud, timed, sheet,
    setLook: (l) => { if (langOf(l) !== lang) hush(); save(LANG, l); setLook(l) },
    setAloud: (on) => { hush(); save(ALOUD, on ? 'on' : 'off'); setAloud(on) },
    setTimed: (on) => { save(CLOCK, on ? 'on' : 'off'); setTimed(on) },
    setSheet: (s) => { hush(); setSheet(s) },
  }), [voice, lang, look, aloud, timed, sheet])
  return <Context.Provider value={now}>{children}</Context.Provider>
}
const NAMES: Record<Look, string> = { en: 'English', hi: 'हिन्दी', roman: 'Hinglish' }
/** English, Hindi, or Hindi in English letters. `waits`: the voice can't begin before the first tap, so it asks for one. */
export function LangButtons({ waits }: { waits?: boolean }) {
  const { look, w, setLook } = useLang()
  return (
    <div className="langs" role="group" aria-label={w.language}>
      {LOOKS_LIKE.map((l) => <button type="button" key={l} lang={TAG[l]} aria-pressed={look === l} onClick={() => setLook(l)}>{NAMES[l]}</button>)}
      {waits && <p>{w.tap}</p>}
    </div>
  )
}
/** A line whose words light up while they are read aloud. Parts between stars are bold. */
export function Said({ line }: { line: string }) {
  const { show } = useLang()
  const word = useSyncExternalStore(watchSaying, () => { const now = sayingNow(); return now?.line === plain(line) ? now.word : -1 })
  let n = -1
  return show(line).split('*').map((part, i) => {
    const words = part.split(/(\s+)/).map((x, j) => { if (!x.trim()) return x; const at = ++n; return at === word ? <mark key={j}>{x}</mark> : x })
    return i % 2 ? <strong key={i}>{words}</strong> : words
  })
}
/** Which of the two choices is being read, or -1. */
export function useSaidChoice(line: string, first: string): number {
  return useSyncExternalStore(watchSaying, () => { const now = sayingNow(); return now?.line !== plain(line) ? -1 : now.word < first.split(/\s+/).length ? 0 : 1 })
}
