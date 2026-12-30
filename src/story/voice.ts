import { everyday } from './everyday'
import type { Lang, Words } from './words'
import type { Beat, Moment, StoryFile } from './types'

/* Lines read aloud. Each one was recorded once by the story maker and saved as a small file named after its words, so a line that changes can never play an old recording. */
export const plain = (line: string): string => line.replaceAll('*', '').trim()
/** A short name made from the words (cyrb53). */
export function clipName(line: string, lang: Lang): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (const ch of `${lang}:${plain(line)}`) { const c = ch.codePointAt(0)!; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
export const choiceLine = (m: Pick<Moment, 'choices'>, t: Pick<Words, 'or'>): string => `${m.choices[0]}, ${t.or} ${m.choices[1]}?`
/** The lines that appear in the middle of a scene. */
const inScene = (beats: Beat[] = []): string[] => beats.flatMap((b) => ('together' in b ? inScene(b.together) : 'inTurn' in b ? inScene(b.inTurn) : 'times' in b ? inScene(b.beats) : b.do === 'say' ? [b.line] : []))
/** Everything the game may read from a story that is already in this language. */
export function linesOf(s: StoryFile, t: Words): string[] {
  const asked = s.moments[s.recall.of]
  return [...new Set([t.true, t.slow, t.remembered, t.other, t.next, t.day, ...(s.start.from ? [s.start.from] : []), s.start.say, s.start.go, t.press(s.start.go), ...inScene(s.start.scene), ...s.moments.flatMap((m) => [m.say, ...(m.ask ? [m.ask] : []), choiceLine(m, t), m.other, m.reply, ...inScene(m.scene), ...inScene(m.wrong)]), ...s.end.map(([, line]) => line), ...s.told.map((x) => x.text), s.recall.ask, s.recall.line, choiceLine(asked, t)].map(plain))]
}

let clips = new Set<string>()
const base = `${import.meta.env.BASE_URL}stories/voice/`
/** Which lines have a recording. Without the list the game simply doesn't offer to read. */
export async function loadClips(get: typeof fetch = fetch): Promise<void> {
  try { const res = await get(`${base}list.json`, { cache: 'no-cache' }), all: unknown = res.ok ? await res.json() : []; clips = new Set(Array.isArray(all) ? all.filter((c) => typeof c === 'string' && /^[a-z0-9]{1,14}$/.test(c)) : []) } catch { clips = new Set() }
}
export const canRead = (lines: string[], lang: Lang): boolean => lines.length > 0 && lines.every((l) => clips.has(clipName(l, lang)))

/** The recording for a line. In Hinglish the everyday words are said too; until those are recorded, the Hindi line is. */
function clipOf(line: string, lang: Lang, casual?: boolean): string | undefined {
  return [...(casual ? [clipName(everyday(line), lang)] : []), clipName(line, lang)].find((c) => clips.has(c))
}
/** Hindi lines, and how the ones with a book's word are said in Hinglish. All of them need a recording. */
export const withEveryday = (lines: string[]): string[] => [...new Set([...lines, ...lines.map(everyday)])]

/** Where these recordings are, so they can be fetched before they are needed and start at once. */
export const clipsFor = (lines: string[], lang: Lang, casual?: boolean): string[] => [...new Set(lines.map((l) => clipOf(l, lang, casual)))].filter((c) => c !== undefined).map((c) => `${base}${c}.mp3`)

/** Plays one file. `true` when it reached the end, `false` when it was stopped or could not play. */
export type Speak = (url: string, begun: (seconds: number) => void) => { over: Promise<boolean>; stop: () => void }
/** When each word begins, from 0 to 1. A longer word takes longer, and a stop is a short rest. */
export function wordTimes(line: string): number[] {
  const need = plain(line).split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[।.!?…]$/.test(w) ? 5 : /[,:]$/.test(w) ? 3 : 0)), all = need.reduce((a, b) => a + b, 0)
  let at = 0
  return need.map((n) => { const from = at / all; at += n; return from })
}
/** The word being said right now, so the screen can light it up. */
export interface Saying { line: string; word: number }
let saying: Saying | null = null, timers: ReturnType<typeof setTimeout>[] = []
const watchers = new Set<() => void>()
const light = (now: Saying | null) => { saying = now; watchers.forEach((w) => w()) }
const dark = () => { timers.forEach(clearTimeout); timers = []; if (saying) light(null) }
export const sayingNow = (): Saying | null => saying
export function watchSaying(then: () => void): () => void { watchers.add(then); return () => { watchers.delete(then) } }

/** Every recording has this much silence before and after its words, in seconds. */
const BEFORE = 0.08, AFTER = 0.14
let stop = () => {}, run = 0
export const hush = (): void => { run++; dark(); stop() }
/** Reads the lines one after the other. It ends early when the player taps on or something else is read. */
export async function read(lines: string[], lang: Lang, speak: Speak, casual?: () => boolean): Promise<void> {
  hush()
  const mine = run
  for (const line of lines) {
    const name = clipOf(line, lang, casual?.())
    if (!name) continue
    const said = plain(line), one = speak(`${base}${name}.mp3`, (seconds) => { if (mine === run) timers = wordTimes(said).map((at, word) => setTimeout(() => light({ line: said, word }), (BEFORE + at * Math.max(0, seconds - BEFORE - AFTER)) * 1000)) })
    stop = one.stop
    const whole = await one.over
    if (mine !== run) return
    dark()
    if (!whole) return
  }
}
