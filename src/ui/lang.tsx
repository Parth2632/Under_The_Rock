import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { canRead, clipsFor, hush, plain, read, sayingNow, watchSaying } from '../story/voice'
import type { StorySound } from '../story/tune'
import { WORDS, type Lang, type Words } from '../story/words'

const LANG = 'utr:lang', ALOUD = 'utr:aloud'
const saved = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, v: string) => { try { localStorage.setItem(key, v) } catch { /* blocked: it lasts until the page closes */ } }
interface Now { lang: Lang; t: Words; setLang: (l: Lang) => void;  aloud: boolean; setAloud: (on: boolean) => void; /** Reads a line, if the player asked for that. */ tell: (...lines: (string | undefined)[]) => Promise<void>; /** Fetches the recordings that may be needed next. */ prepare: (lines: string[]) => void }
const nothing = () => {}, Context = createContext<Now>({ lang: 'en', t: WORDS.en, setLang: nothing, aloud: false, setAloud: nothing, tell: async () => {}, prepare: nothing })
export const useLang = (): Now => useContext(Context)
/** The player's language, and whether the game reads to them. Both are remembered on this device. */
export function LangProvider({ children, sound }: { children: ReactNode; sound: StorySound }) {
  const [lang, setLang] = useState<Lang>(() => (saved(LANG) === 'hi' ? 'hi' : 'en')), [aloud, setAloud] = useState(() => saved(ALOUD) !== 'off')
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => hush, [])
  const talks = useRef(0)
  const now = useMemo<Now>(() => ({
    lang, t: WORDS[lang], setLang: (l) => { hush(); save(LANG, l); setLang(l) }, aloud,
    setAloud: (on) => { hush(); save(ALOUD, on ? 'on' : 'off'); setAloud(on) },
    prepare: (lines) => { if (aloud) sound.ready(clipsFor(lines, lang)) },
    tell: async (...lines) => {
      const say = lines.filter((l) => l !== undefined).map((l) => plain(l))
      if (!aloud || !say.length || sound.mode() === 'off') return
      const mine = ++talks.current
      sound.talk(true) // the music steps back while someone speaks
      await read(say, lang, sound.speak)
      if (mine === talks.current) sound.talk(false)
    },
  }), [lang, aloud, sound])
  return <Context.Provider value={now}>{children}</Context.Provider>
}
/** On the first screen: which language, and whether to read aloud. Reading is offered only when these lines were recorded. `waits`: nothing can be heard before the first tap. */
export function LangButtons({ lines, waits }: { lines: string[]; waits: boolean }) {
  const { lang, t, setLang, aloud, setAloud } = useLang()
  const offered = canRead(lines, lang)
  return (
    <div className="langs" role="group" aria-label={t.language}>
      <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
      <button type="button" lang="hi" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')}>हिन्दी</button>
      {offered && <button type="button" className="aloud" aria-pressed={aloud} onClick={() => setAloud(!aloud)}><i aria-hidden="true" />{t.aloud}</button>}
      {offered && aloud && waits && <p>{t.tap}</p>}
    </div>
  )
}
/** A line whose words light up while they are read aloud. Parts between stars are bold. */
export function Said({ line }: { line: string }) {
  const word = useSyncExternalStore(watchSaying, () => { const now = sayingNow(); return now?.line === plain(line) ? now.word : -1 })
  let n = -1
  return line.split('*').map((part, i) => {
    const words = part.split(/(\s+)/).map((w, j) => { if (!w.trim()) return w; const at = ++n; return at === word ? <mark key={j}>{w}</mark> : w })
    return i % 2 ? <strong key={i}>{words}</strong> : words
  })
}
/** Which of the two choices is being read, or -1. */
export function useSaidChoice(line: string, first: string): number {
  return useSyncExternalStore(watchSaying, () => { const now = sayingNow(); return now?.line !== plain(line) ? -1 : now.word < first.split(/\s+/).length ? 0 : 1 })
}
