import { ask, json, Refused, sleep, WAITS } from '../game/server'
import type { StoryFile } from './types'
import type { Lang } from './words'

/* How many players picked each answer today. Only counts: nobody is named, or can be. */
export interface Chosen { date: string; players: number; /** For each story and each choice: how many picked the first answer and the second. */ chose: [number, number][][]; /** How many players got 0 right, 1 right, and so on. */ right?: number[] }
type Box = Pick<Storage, 'getItem' | 'setItem'>
const KEY = 'utr:chose', ENOUGH = 20 // other players. With fewer, a share says more than we know.
const browserBox = (): Box | undefined => { try { return window.localStorage } catch { return undefined } }
const isCount = (n: unknown, most = Infinity) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= most

/** The server's answer is checked before any of it reaches the page. */
export function isChosen(v: unknown, date: string): v is Chosen {
  const c = v as Partial<Chosen> | null
  return typeof c === 'object' && c !== null && c.date === date && isCount(c.players) && Array.isArray(c.chose) && c.chose.length <= 3 &&
    (c.right === undefined || (Array.isArray(c.right) && c.right.length <= 16 && c.right.every((n) => isCount(n)) && c.right.reduce((a, b) => a + b, 0) <= c.players!)) &&
    c.chose.every((s) => Array.isArray(s) && s.length === 5 && s.every((m) => Array.isArray(m) && m.length === 2 && m.every((n) => isCount(n)) && m[0] + m[1] <= c.players!))
}

/** The picks this device finished the day with, if it did. */
export function keptPicks(date: string, box: Box | undefined = browserBox()): number[][] | null {
  try { const kept = JSON.parse(box?.getItem(KEY) ?? 'null') as { date?: string; picks?: number[][] } | null; return kept?.date === date && Array.isArray(kept.picks) && kept.picks.every((p) => Array.isArray(p) && p.every((n) => n === 0 || n === 1 || n === -1)) ? kept.picks : null } catch { return null }
}
/** The first picks of the day are the ones that count. */
export function firstPicks(date: string, picks: number[][], box: Box | undefined = browserBox()): number[][] {
  const kept = keptPicks(date, box); if (kept) return kept
  try { box?.setItem(KEY, JSON.stringify({ date, picks })) } catch { /* blocked: the server still counts a player once */ }
  return picks
}
/** Sends today's first picks, with how many were right, and brings back everybody's. Null when the server can't be reached. */
export async function sendPicks(date: string, picks: number[][], right: number, get: typeof fetch = (...a) => fetch(...a)): Promise<Chosen | null> {
  for (let turn = 0; ; turn++) {
    try { const said = await ask(get, `/tales/${date}/picks`, json('PUT', { picks, right })); return isChosen(said, date) ? said : null }
    catch (e) { if (e instanceof Refused || turn === WAITS.length) return null; await sleep(WAITS[turn]) }
  }
}

const SAYS: Record<Lang, { rare: (p: number, what: string) => string; fooled: (p: number, what: string) => string; most: (p: number, what: string) => string }> = {
  en: { rare: (p, w) => `Only ${p}% chose “${w}”. You did, and it was right.`, fooled: (p, w) => `${p}% chose “${w}”. You were not the only one fooled.`, most: (p, w) => `${p}% chose “${w}”, and so did you.` },
  hi: { rare: (p, w) => `सिर्फ़ ${p}% लोगों ने “${w}” चुना। आपने भी, और वही सही था।`, fooled: (p, w) => `${p}% लोगों ने “${w}” चुना। धोखा सिर्फ़ आपने नहीं खाया।`, most: (p, w) => `${p}% लोगों ने “${w}” चुना, और आपने भी।` },
}
/** The one most interesting thing about how others chose. Nothing until enough real people have played. `stories` are in the language on screen. */
export function chosenLine(c: Chosen, stories: StoryFile[], picks: number[][], lang: Lang): string | null {
  if (c.players - 1 < ENOUGH) return null
  const mine = stories.flatMap((s, i) => s.moments.flatMap((m, k) => {
    const pick = picks[i]?.[k], both = c.chose[i]?.[k], all = both ? both[0] + both[1] : 0
    return pick === undefined || pick < 0 || !all ? [] : [{ right: pick === m.real, part: Math.min(99, Math.max(1, Math.round((both[pick] / all) * 100))), what: m.choices[pick].replace(/[“”]/g, '') }]
  })).sort((a, b) => a.part - b.part)
  const rare = mine.find((m) => m.right && m.part <= 40), fooled = mine.findLast((m) => !m.right && m.part >= 50), most = mine.findLast((m) => m.right)
  return rare ? SAYS[lang].rare(rare.part, rare.what) : fooled ? SAYS[lang].fooled(fooled.part, fooled.what) : most ? SAYS[lang].most(most.part, most.what) : null
}
