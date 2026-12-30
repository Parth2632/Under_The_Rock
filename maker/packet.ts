import { createHash } from 'node:crypto'
import type { Story } from './facts'
import type { Known } from './grade'
import { plantLie } from './plantLie'

export interface Line { id: string; line: string; quote: string }
/** A line whose right verdict we already know: a planted lie, a real past overreach, or a line known to be fine. Empty for tonight's own lines. */
export type Trap = '' | 'lie' | 'too far' | 'true'
/** Kept away from the checker. */
export type Key = Record<string, { story: string; step: number; line: string; trap: Trap; mark: string }>
export interface Verdict { id: string; verdict: string; problem?: string }
/** Changes when the line or its quote changes. */
const markOf = (line: string, quote: string) => createHash('sha256').update(`${line}|${quote}`).digest('hex').slice(0, 16)

/** A small repeatable shuffler (mulberry32), so the same seed builds the same packet. */
export function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffle<T>(list: T[], next: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Every claim a player must trust: each card, and each "so" that says one thing caused the next. Notes are jokes without facts, and the last reader checks those. */
export const claims = (s: Story & { premiseQuote?: string }) => [...(s.premise ? [{ step: -1, line: s.premise, quote: s.premiseQuote ?? '' }] : []), ...s.steps.flatMap((step, i) => {
  const quote = step.quote ?? '', before = s.steps[i - 1]
  return [
    { step: i, line: step.card, quote },
    ...(before && /\b(so|because|this)\b/i.test(step.link) ? [{ step: i, line: `${before.card}, ${step.link.replace(/,$/, '')} ${step.card}`, quote: `${before.quote ?? ''} … ${quote}` }] : []),
  ]
})]

// Four true lines, because a few of ours are borderline. With two, a careful checker was thrown out twice in one run without missing a single lie (31 December 2026).
const LIES = 2, OLD_MISTAKES = 3, OLD_TRUE = 4
/** The lines of these stories that nobody judged yet, with traps mixed in. */
export function buildPacket(stories: Story[], seed: number, known: Known[], settled: Record<string, unknown>): { lines: Line[]; key: Key } {
  const next = random(seed)
  const own = stories.flatMap((s) => claims(s).map((c) => ({ story: s.id, ...c, trap: '' as Trap }))).filter((l) => !(markOf(l.line, l.quote) in settled))
  if (!own.length) return { lines: [], key: {} }
  const lies = shuffle(stories.flatMap((s) => claims(s).filter((_, i) => i % 2 === 0).map((c) => ({ story: s.id, ...c }))), next)
    .flatMap((l) => { const lie = plantLie(l.line, Math.floor(next() * 1000)); return lie ? [{ ...l, line: lie.text, trap: 'lie' as Trap }] : [] }).slice(0, LIES)
  // Checkers catch planted lies easily. Our own past overreaches are harder, so they are the better trap.
  const old = (group: Trap, n: number) => shuffle(known.filter((k) => k.group === group), next).slice(0, n).map((k) => ({ story: '', step: 0, line: k.line, quote: k.quote, trap: group }))
  const lines: Line[] = [], key: Key = {}
  shuffle([...own, ...lies, ...old('too far', OLD_MISTAKES), ...old('true', OLD_TRUE)], next).forEach(({ quote, ...row }, i) => {
    const id = `L${String(i + 1).padStart(3, '0')}`
    lines.push({ id, line: row.line, quote })
    key[id] = { ...row, mark: markOf(row.line, quote) }
  })
  return { lines, key }
}
export const marksOf = (s: Story) => claims(s).map((c) => ({ ...c, mark: markOf(c.line, c.quote) }))

/** Only "full" passes. If the checker falls for a trap, or rejects most lines known to be fine, none of its replies count. */
export function scorePacket(key: Key, replies: Verdict[]) {
  const said = new Map(replies.map((r) => [r.id, r]))
  const rows = Object.entries(key).map(([id, k]) => ({ ...k, verdict: said.get(id)?.verdict ?? 'no reply', problem: said.get(id)?.problem ?? '' }))
  const traps = rows.filter((r) => r.trap === 'lie' || r.trap === 'too far'), fine = rows.filter((r) => r.trap === 'true')
  const missed = traps.filter((r) => !['no', 'partly'].includes(r.verdict)), harsh = fine.filter((r) => r.verdict !== 'full')
  return { trusted: missed.length === 0 && harsh.length * 2 <= fine.length, missed, traps: traps.length, own: rows.filter((r) => !r.trap) }
}
