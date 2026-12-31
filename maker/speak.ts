import { Mp3Encoder } from '@breezystack/lamejs'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { hostLines } from '../src/story/host'
import { clipName, linesOf, withEveryday } from '../src/story/voice'
import { roman } from '../src/story/roman'
import type { StoryFile } from '../src/story/types'
import { inLang, WORDS, type Lang } from '../src/story/words'

/* Records the lines of a story with Gemini's free voice: one request for a whole story, because only a few are free each day.
   The recording is cut into one small file for each line, and another model listens to every piece before it is kept. */
const DIR = 'public/stories/voice', RATE = 24000, STEP = RATE / 100
const MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] // each has its own free limit
const VOICE: Record<Lang, string> = { hi: 'Sulafat', en: 'en-in-storyteller-9' } // a new voice needs every old recording of that language gone, or one story has two people
const STYLE: Record<Lang, string> = {
  hi: 'a warm, friendly Indian woman telling a story to her family in natural everyday Hindi, clear and unhurried',
  en: 'a warm Indian woman with dry humour telling a story to her family, amused, lively when something surprising happens, clear and unhurried',
}
export interface Keys { gemini: string; groq: string }
export type Piece = [from: number, to: number]

/** The samples inside a WAV file. */
export function samples(wav: Buffer): Int16Array {
  if (wav.toString('latin1', 0, 4) !== 'RIFF') throw new Error('the voice service sent no sound')
  for (let at = 12; at + 8 <= wav.length;) {
    const size = wav.readUInt32LE(at + 4), name = wav.toString('latin1', at, at + 4)
    if (name === 'fmt ' && (wav.readUInt16LE(at + 10) !== 1 || wav.readUInt32LE(at + 12) !== RATE)) throw new Error('the sound is not in the expected format')
    if (name === 'data') { const part = wav.subarray(at + 8, Math.min(wav.length, at + 8 + size)); return new Int16Array(new Uint8Array(part.subarray(0, part.length & ~1)).buffer) }
    at += 8 + size + (size & 1)
  }
  throw new Error('the sound file is empty')
}
/** Finds where each line begins and ends: at long silences, with every piece about as long as its words need. In hundredths of a second. */
export function cut(x: Int16Array, lines: string[]): Piece[] {
  const n = Math.floor(x.length / STEP), loud = Array.from({ length: n }, (_, i) => { let s = 0; for (let k = i * STEP; k < (i + 1) * STEP; k++) s += (x[k] / 32768) ** 2; return Math.sqrt(s / STEP) })
  const floor = Math.max(0.004, [...loud].sort((a, b) => a - b)[Math.floor(n * 0.95)] * 0.03), gaps: Piece[] = []
  for (let i = 0; i < n; i++) if (loud[i] < floor) { const from = i; while (i < n && loud[i] < floor) i++; if (i - from >= 18) gaps.push([from, i]) }
  const start = gaps[0]?.[0] === 0 ? gaps.shift()![1] : 0, end = (gaps.at(-1)?.[1] ?? 0) >= n - 1 ? gaps.pop()![0] : n
  const need = lines.map((l) => l.length + 6), pace = (end - start - gaps.reduce((s, [a, b]) => s + (b - a > 45 ? b - a : 0), 0)) / need.reduce((a, b) => a + b, 0)
  const stops: Piece[] = [[start, start], ...gaps, [end, end]], m = stops.length
  if (m <= lines.length) throw new Error('too few pauses to find every line')
  let best = stops.map((_, i) => (i ? Infinity : 0)); const back: number[][] = []
  need.forEach((want, k) => {
    const next = stops.map(() => Infinity), from = stops.map(() => 0)
    for (let j = k + 1; j < m; j++) for (let i = k; i < j; i++) {
      const cost = best[i] + 4 * Math.log(Math.max(1, stops[j][0] - stops[i][1]) / (pace * want)) ** 2 - (j === m - 1 ? 0 : Math.min(1.2, (stops[j][1] - stops[j][0]) / 100) * 3)
      if (cost < next[j]) { next[j] = cost; from[j] = i }
    }
    best = next; back.push(from)
  })
  const out: Piece[] = []
  for (let k = lines.length - 1, j = m - 1; k >= 0; k--) { const i = back[k][j]; out.unshift([stops[i][1], stops[j][0]]); j = i }
  return out
}
/** How much of a line was heard, from 0 to 1. Spelling, stops and numbers written another way don't count much. */
export function heardWell(line: string, heard: string): number {
  if (/[\u0900-\u097f]/.test(line) && /[a-z]/i.test(heard)) return Math.max(shared(line, heard), shared(roman(line), roman(heard))) // English words come back in English letters
  return shared(line, heard)
}
function shared(line: string, heard: string): number {
  const bare = (t: string) => [...t.normalize('NFD').toLowerCase().replace(/[^a-z\u0905-\u0939]/g, '').replace(/भ/g, 'ब')], a = bare(line), b = bare(heard)
  let row = new Array<number>(b.length + 1).fill(0)
  for (const c of a) { const next = [0]; for (let j = 1; j <= b.length; j++) next[j] = c === b[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]); row = next }
  return a.length ? row[b.length] / a.length : 0
}
export function mp3(x: Int16Array): Buffer {
  const made = new Mp3Encoder(1, RATE, 40), parts: Uint8Array[] = []
  for (let i = 0; i < x.length; i += 1152) parts.push(new Uint8Array(made.encodeBuffer(x.subarray(i, i + 1152))))
  parts.push(new Uint8Array(made.flush())); return Buffer.concat(parts)
}

async function ask(lines: string[], lang: Lang, key: string, model: string): Promise<Buffer> {
  const content = lines.map((text) => ({ type: 'text', text: `${text} <long pause>`, annotations: [{ type: 'speech_metadata', style: STYLE[lang] }] }))
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ model, input: [{ type: 'user_input', content }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: VOICE[lang] }] } }), signal: AbortSignal.timeout(170_000) })
  if (!res.ok) throw new Error(`${model} said ${res.status}`)
  const { steps } = await res.json() as { steps?: { content?: { data?: string }[] }[] }
  return Buffer.from(steps?.flatMap((s) => s.content ?? []).find((c) => c.data)?.data ?? '', 'base64')
}
async function listen(wav: Buffer, lang: Lang, key: string): Promise<{ word: string; start: number; end: number }[]> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'story.wav')
  for (const [k, v] of [['model', 'whisper-large-v3'], ['language', lang], ['response_format', 'verbose_json'], ['timestamp_granularities[]', 'word']]) form.append(k, v)
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(100_000) })
  if (!res.ok) throw new Error(`the listener said ${res.status}`)
  return (await res.json() as { words?: { word: string; start: number; end: number }[] }).words ?? []
}
export interface Report { story: string; lang: Lang; kept: number; bad: string[] }
/** The lines of these stories that have no recording yet. */
export const missing = (name: string, lang: Lang): string[] => linesFor(name, lang).filter((l) => !existsSync(`${DIR}/${clipName(l, lang)}.mp3`))
const linesFor = (name: string, lang: Lang) => (lang === 'hi' ? withEveryday : (l: string[]) => l)([...new Set(name.split('+').flatMap((one) => (one === 'host' ? hostLines(lang) : linesOf(inLang(JSON.parse(readFileSync(`public/stories/${one}.json`, 'utf8')) as StoryFile, lang), WORDS[lang]))))])
/** Records what is missing. A line that doesn't sound right is left out, and the game then simply doesn't read it. The name `host` means the narrator's own lines, which every story uses; names joined with + share one request. `saved` is a recording made earlier. */
export async function speakStory(name: string, lang: Lang, keys: Keys, saved?: Buffer): Promise<Report> {
  mkdirSync(DIR, { recursive: true })
  const all = linesFor(name, lang)
  const lines = saved ? all : missing(name, lang), report: Report = { story: name, lang, kept: 0, bad: [] }
  if (!lines.length) return report
  let wav = saved
  for (const model of MODELS) { if (wav) break; try { wav = await ask(lines, lang, keys.gemini, model) } catch (e) { if (model === MODELS.at(-1)) throw e; console.log((e as Error).message) } }
  const x = samples(wav!), words = await listen(wav!, lang, keys.groq)
  cut(x, lines).forEach(([a, b], i) => {
    const heard = words.filter((w) => { const mid = (w.start + w.end) * 50; return mid >= a - 25 && mid < b + 25 }).map((w) => w.word).join(' ')
    if (heardWell(lines[i], heard) < 0.6) { report.bad.push(`${lines[i]} = ${heard}`); return }
    writeFileSync(`${DIR}/${clipName(lines[i], lang)}.mp3`, mp3(x.slice(Math.max(0, a - 8) * STEP, (b + 14) * STEP))); report.kept++
  })
  writeFileSync(`${DIR}/list.json`, `${JSON.stringify(readdirSync(DIR).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort())}\n`)
  return report
}
