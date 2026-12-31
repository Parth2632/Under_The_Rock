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
  return [...new Set([t.true, t.slow, t.remembered, t.other, t.next, t.day, t.more, ...(s.start.from ? [s.start.from] : []), s.start.say, s.start.go, t.press(s.start.go), ...inScene(s.start.scene), ...s.moments.flatMap((m) => [m.say, ...(m.ask ? [m.ask] : []), choiceLine(m, t), ...(m.secret ? [t.truth(m.choices[m.real])] : []), m.other, m.reply, ...inScene(m.scene), ...inScene(m.wrong)]), ...s.end.map(([, line]) => line), ...s.told.map((x) => x.text), s.recall.ask, s.recall.line, choiceLine(asked, t)].map(plain))]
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

/** What is known about a recording once it plays. */
export interface Begun { seconds: number; /** The quiet parts inside it, in seconds. */ rests?: Rest[]; /** How much of it has been heard, in seconds. It stands still while the sound does. */ heard?: () => number }
/** Plays one file. `true` when it reached the end, `false` when it was stopped or could not play. */
export type Speak = (url: string, begun: (b: Begun) => void) => { over: Promise<boolean>; stop: () => void }
export type Rest = [from: number, to: number]
/** The silences of a recording: at the start, between its parts, and at the end. */
export function restsIn(sound: Float32Array, rate: number): Rest[] {
  const step = Math.round(rate / 100), loud = Array.from({ length: Math.floor(sound.length / step) }, (_, i) => { let sum = 0; for (let k = i * step; k < (i + 1) * step; k++) sum += sound[k] ** 2; return Math.sqrt(sum / step) })
  const quiet = ([...loud].sort((a, b) => b - a)[Math.floor(loud.length / 10)] ?? 0) * 0.06, rests: Rest[] = []
  for (let i = 0; i < loud.length; i++) { if (loud[i] >= quiet) continue; const from = i; while (i < loud.length && loud[i] < quiet) i++; if (i - from >= 12 || !from || i === loud.length) rests.push([from / 100, i / 100]) }
  return rests
}
const FULL = /[।.!?…]["”’]?$/, HALF = /[,:;][”’]?$/, letters = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + 3 * (w.match(/[\p{N}₹$%]/gu)?.length ?? 0) // a number is longer to say than to write

/** Recordings have about this much silence around their words, in seconds. */
const BEFORE = 0.08, AFTER = 0.14
/** When each word begins, in seconds. The speaker's own rests show where a sentence ends, and between two rests a longer word takes longer. */
export function wordTimes(line: string, seconds: number, rests: Rest[] = []): number[] {
  const words = plain(line).split(/\s+/), start = rests[0]?.[0] === 0 ? rests[0][1] : BEFORE, last = rests.at(-1), end = last && last[1] > seconds - 0.03 && last[0] > start ? last[0] : seconds - AFTER
  const inner = rests.filter(([a, b]) => a > start && b < end), marks = words.flatMap((w, i) => (i === words.length - 1 ? [] : FULL.test(w) ? [{ i, full: true }] : HALF.test(w) ? [{ i, full: false }] : []))
  const need = words.map(letters), all = need.reduce((a, b) => a + b, 0), talking = end - start - inner.reduce((n, [a, b]) => n + b - a, 0)
  // Where each rest would be if there were only talking, so the guess for a full stop can be compared with the rests that were really made.
  let gone = 0; const spots = inner.map(([a, b]) => { const at = a - start - gone; gone += b - a; return { at, from: a, to: b } })
  const guess = marks.map(({ i }) => (need.slice(0, i + 1).reduce((a, b) => a + b, 0) / all) * talking)
  // The cheapest way to give the stops of the sentence, in order, to the rests of the recording.
  type Way = { cost: number; pairs: [number, number][] }
  const ways: Way[][] = Array.from({ length: marks.length + 1 }, () => [])
  for (let m = marks.length; m >= 0; m--) for (let r = spots.length; r >= 0; r--) {
    const can: Way[] = m === marks.length && r === spots.length ? [{ cost: 0, pairs: [] }] : []
    if (m < marks.length) { const w = ways[m + 1][r]; can.push({ cost: w.cost + (marks[m].full ? 0.7 : 0.2), pairs: w.pairs }) }
    if (r < spots.length) { const w = ways[m][r + 1]; can.push({ cost: w.cost + Math.min(0.7, spots[r].to - spots[r].from), pairs: w.pairs }) }
    if (m < marks.length && r < spots.length) { const w = ways[m + 1][r + 1]; can.push({ cost: w.cost + Math.abs(guess[m] - spots[r].at), pairs: [[m, r], ...w.pairs] }) }
    ways[m][r] = can.reduce((a, b) => (b.cost < a.cost ? b : a))
  }
  const times: number[] = []; let word = 0, from = start
  for (const [upTo, stop, next] of [...ways[0][0].pairs.map(([m, r]) => [marks[m].i + 1, spots[r].from, spots[r].to]), [words.length, end, end]]) {
    const part = need.slice(word, upTo).map((n, k) => n + (k < upTo - word - 1 && FULL.test(words[word + k]) ? 5 : k < upTo - word - 1 && HALF.test(words[word + k]) ? 3 : 0)), sum = part.reduce((a, b) => a + b, 0)
    for (const n of part) { times.push(from); from += (n / sum) * Math.max(0, stop - times[word] || 0) }
    word = upTo; from = next
  }
  return times
}
/** The word being said right now, so the screen can light it up. */
export interface Saying { line: string; word: number }
let saying: Saying | null = null, timer: ReturnType<typeof setInterval> | undefined
const watchers = new Set<() => void>()
const light = (now: Saying | null) => { saying = now; watchers.forEach((w) => w()) }
const dark = () => { clearInterval(timer); if (saying) light(null) }
export const sayingNow = (): Saying | null => saying
export function watchSaying(then: () => void): () => void { watchers.add(then); return () => { watchers.delete(then) } }

/** Lights each word as it is heard, not as it was planned. */
function follow(line: string, { seconds, rests, heard }: Begun) {
  const at = wordTimes(line, seconds, rests), from = performance.now(), now = heard ?? (() => (performance.now() - from) / 1000)
  let on = -1
  timer = setInterval(() => { const t = now(); let word = on; while (word + 1 < at.length && at[word + 1] <= t) word++; if (word !== on) { on = word; light({ line, word }) } }, 30)
}
/** A breath between two lines, in milliseconds. The recordings add about 200 of their own. */
export const BREATH = 350
let stop = () => {}, run = 0
export const hush = (): void => { run++; dark(); stop() }
/** Reads the lines one after the other. It ends early when the player taps on or something else is read. `begun` hears how long the first one takes, when it can be heard. */
export async function read(lines: string[], lang: Lang, speak: Speak, casual?: () => boolean, begun?: (seconds: number) => void): Promise<void> {
  hush()
  const mine = run
  let some = false
  for (const line of lines) {
    const name = clipOf(line, lang, casual?.())
    if (!name) continue
    if (some) { await new Promise<void>((r) => { const id = setTimeout(r, BREATH); stop = () => { clearTimeout(id); r() } }); if (mine !== run) return }
    const one = speak(`${base}${name}.mp3`, (b) => { if (mine !== run) return; if (!some) begun?.(b.seconds); some = true; follow(plain(line), b) })
    stop = one.stop
    const whole = await one.over
    if (mine !== run) return
    dark(); some = true
    if (!whole) return
  }
}
