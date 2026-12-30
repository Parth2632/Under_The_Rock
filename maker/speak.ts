import { mkdirSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { clipName, linesOf } from '../src/story/voice'
import type { StoryFile } from '../src/story/types'
import { inLang, WORDS, type Lang } from '../src/story/words'

/* Records the lines of a story with Sarvam's voice, once, as small files the game plays. Lines that are already recorded are never paid for again. */
const URL = 'https://api.sarvam.ai/text-to-speech', DIR = 'public/stories/voice'
const RUPEES = 20 / 10_000 // for each letter, bulbul:v4-flash, read on 30 December 2026
export const VOICES: Record<Lang, { language_code: string; speaker: string }> = { hi: { language_code: 'hi-IN', speaker: 'roopa_hi_narration' }, en: { language_code: 'en-IN', speaker: 'aditi_en_stories' } }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function record(text: string, lang: Lang, key: string, { get = fetch, speaker = VOICES[lang].speaker, wait = sleep } = {}): Promise<Buffer> {
  for (let turn = 0; ; turn++) {
    const res = await get(URL, { method: 'POST', signal: AbortSignal.timeout(40_000), headers: { 'content-type': 'application/json', 'api-subscription-key': key }, body: JSON.stringify({ text, language_code: VOICES[lang].language_code, model: 'bulbul:v4-flash', speaker, pace: 0.95, speech_sample_rate: 24000, output_audio_codec: 'mp3' }) })
    if (res.ok) {
      const { audios } = await res.json() as { audios?: string[] }, file = Buffer.from(audios?.[0] ?? '', 'base64')
      if (file.length < 800 || !(file.subarray(0, 3).toString('latin1') === 'ID3' || file[0] === 0xff)) throw new Error('Sarvam sent something that is not a sound file')
      return file
    }
    if ((res.status === 429 || res.status >= 500) && turn < 3) { await wait(1500 * 2 ** turn); continue }
    const why = await res.json().then((b: { error?: { message?: string } }) => b.error?.message, () => '')
    throw new Error(res.status === 402 ? 'Sarvam: no credit left' : `Sarvam said ${res.status}: ${String(why).slice(0, 200)}`)
  }
}
/** Records what is missing. With `dry` it only counts. */
export async function speakStories(names: string[], langs: Lang[], key: string | undefined, dry = false): Promise<{ letters: number; rupees: number; made: number }> {
  const todo = new Map<string, { text: string; lang: Lang }>()
  mkdirSync(DIR, { recursive: true })
  for (const n of names) for (const lang of langs) for (const text of linesOf(inLang(JSON.parse(readFileSync(`public/stories/${n}.json`, 'utf8')) as StoryFile, lang), WORDS[lang])) { const name = clipName(text, lang); if (!existsSync(`${DIR}/${name}.mp3`)) todo.set(name, { text, lang }) }
  const letters = [...todo.values()].reduce((n, t) => n + t.text.length, 0), sum = { letters, rupees: Math.round(letters * RUPEES * 100) / 100, made: 0 }
  if (dry) return sum
  if (!key) throw new Error('no SARVAM_API_KEY in .env.local')
  const jobs = [...todo], list = () => writeFileSync(`${DIR}/list.json`, `${JSON.stringify(readdirSync(DIR).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort())}\n`)
  try { await Promise.all([0, 1, 2, 3].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { writeFileSync(`${DIR}/${j[0]}.mp3`, await record(j[1].text, j[1].lang, key)); sum.made++ } })) } finally { jobs.length = 0; list() }
  return sum
}
