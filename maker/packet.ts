import { createHash } from 'node:crypto'
import type { Question } from '../src/day/types'
import { judge } from '../src/judge/judge'
import { claims, type SavedPage } from './gate'
import type { Known } from './grade'
import { plain } from './page'
import { plantLie } from './plantLie'

export interface SupportItem { id: string; line: string; quote: string }
export interface SolveItem { id: string; question: string; pages: string[] }
/** A line whose right verdict we already know: a planted lie, a real past overreach, or a line known to be fine. Empty for tonight's own lines. */
export type Trap = '' | 'lie' | 'too far' | 'true'
/** Kept away from the checker. */
export type Key = Record<string, { question: string; where: string; line: string; trap: Trap; mark: string }>
/** What a trusted checker already said about a line, by its mark. */
export type Settled = Record<string, { ok: boolean; problem: string; /** The exam this checker passed or failed: its model, instructions and test. */ by?: string }>
/** Changes when the line or its quote changes. */
const markOf = (line: string, quote: string) => createHash('sha256').update(`${line}|${quote}`).digest('hex').slice(0, 16)
/** Changes when anything the blind player reads changes. The answers aren't part of it, because it never sees them. */
export const solveMark = (i: SolveItem) => createHash('sha256').update(JSON.stringify([i.question, i.pages])).digest('hex').slice(0, 16)
export interface Verdict { id: string; verdict: string; problem?: string }
export interface Solved { id: string; answer: string; also: string[]; twoMeanings: string | null }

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

const LIES_PER_QUESTION = 1, OLD_MISTAKES = 4, OLD_TRUE = 3, PAGE_PART = 8000

/** One packet for the line checker, with traps mixed in, and one for the blind player. */
export function buildPackets(questions: Question[], pages: SavedPage[], seed: number, known: Known[] = [], settled: Settled = {}): { support: SupportItem[]; solve: SolveItem[]; key: Key } {
  const next = random(seed)
  const rows = questions.flatMap((q) => {
    const lines = claims(q)
      .map((c) => ({ question: q.id, where: c.where, line: c.text, quote: c.quotes.join(' … '), trap: '' as Trap }))
    // Answers to a question about facts are claims too. An everyday answer is not. The question itself states facts, so it gets all of the question's proof.
    const answers = q.accepted.filter((a) => a.sources).map((a) => ({ question: q.id, where: `answer "${a.name}"`, line: `Question: ${q.text} One right answer: ${a.name}`, quote: [...new Set([...a.sources!, q.factSource, ...q.story.map((l) => l.source)].map((s) => s.quote))].join(' … '), trap: '' as Trap }))
    const lies = shuffle(lines.filter((l) => l.where === 'fact' || l.where.startsWith('story')), next).flatMap((l) => {
      const lie = plantLie(l.line, Math.floor(next() * 1000))
      return lie ? [{ ...l, line: lie.text, trap: 'lie' as Trap }] : []
    }).slice(0, LIES_PER_QUESTION)
    // A line that was judged before isn't asked again. The checker isn't fully consistent, so asking twice would be luck.
    return [...[...lines, ...answers].filter((l) => !settled[markOf(l.line, l.quote)]), ...lies]
  })
  // Checkers catch planted lies easily. Our own past overreaches are harder, so they are the better trap.
  const old = (group: Trap, n: number) => shuffle(known.filter((k) => k.group === group), next).slice(0, n)
    .map((k) => ({ question: '', where: 'trap', line: k.line, quote: k.quote, trap: group }))
  // Traps only test a checker that has something to check.
  if (rows.every((r) => r.trap)) rows.length = 0
  else rows.push(...old('too far', OLD_MISTAKES), ...old('true', OLD_TRUE))
  const support: SupportItem[] = [], key: Key = {}
  shuffle(rows, next).forEach(({ quote, ...row }, i) => {
    const id = `L${String(i + 1).padStart(3, '0')}`
    support.push({ id, line: row.line, quote })
    key[id] = { ...row, mark: markOf(row.line, quote) }
  })
  const text = new Map(pages.map((p) => [p.url, p.text]))
  // Only the part of each page around its proof. Some pages are mostly menus, and one was 135,000 letters long.
  const around = (url: string, quote: string) => {
    const page = text.get(url) ?? '', at = Math.max(0, page.indexOf(plain(quote)))
    return page.slice(Math.max(0, at - PAGE_PART / 2), at + PAGE_PART / 2)
  }
  // The testers have played the everyday questions already.
  const solve = questions.filter((q) => !q.hook).map((q) => {
    const sources = new Map(q.accepted.flatMap((a) => a.sources ?? []).reverse().map((s) => [s.url, s.quote]))
    return { id: q.id, question: q.text, pages: [...sources].map(([url, quote]) => around(url, quote)) }
  })
  return { support, solve, key }
}

/** Every line of these questions without a clear yes from a trusted checker. A line nobody judged is not a yes. */
export function notPassed(questions: Question[], settled: Settled) {
  return Object.values(buildPackets(questions, [], 0).key).filter((k) => !k.trap && settled[k.mark]?.ok !== true)
    .map((k) => ({
      question: k.question, where: k.where, line: k.line, rejected: k.mark in settled,
      verdict: k.mark in settled ? 'rejected, and not changed since' : 'no reply', problem: settled[k.mark]?.problem ?? 'nobody has checked it. Run packets again',
    }))
}
/** Only the ones a checker said no to. */
export const stillRejected = (questions: Question[], settled: Settled) => notPassed(questions, settled).filter((f) => f.rejected)

/** Only "full" passes. If the checker falls for a trap, or rejects most lines known to be fine, none of its replies count. */
export function scoreSupport(key: Key, replies: Verdict[]) {
  const said = new Map(replies.map((r) => [r.id, r]))
  const rows = Object.entries(key).map(([id, k]) => ({ id, ...k, verdict: said.get(id)?.verdict ?? 'no reply', problem: said.get(id)?.problem ?? '' }))
  const traps = rows.filter((r) => r.trap === 'lie' || r.trap === 'too far'), fine = rows.filter((r) => r.trap === 'true')
  const missed = traps.filter((r) => !['no', 'partly'].includes(r.verdict)), harsh = fine.filter((r) => r.verdict !== 'full')
  return { trusted: missed.length === 0 && harsh.length * 2 <= fine.length, missed, harsh, traps: traps.length, failed: rows.filter((r) => !r.trap && r.verdict !== 'full') }
}

/** The blind player must reach a listed answer. Its other answers show what our list may be missing. */
export function scoreSolve(questions: Question[], replies: Solved[]): { id: string; ok: boolean; problem: string; unlisted: string[] }[] {
  return questions.filter((q) => !q.hook).map((q) => {
    const r = replies.find((x) => x.id === q.id)
    if (!r) return { id: q.id, ok: false, problem: 'no reply', unlisted: [] }
    const unlisted = (r.also ?? []).filter((a) => judge(a, q).kind !== 'right')
    if (r.twoMeanings) return { id: q.id, ok: false, problem: `two meanings: ${r.twoMeanings}`, unlisted }
    const ok = judge(r.answer ?? '', q).kind === 'right'
    return { id: q.id, ok, problem: ok ? '' : `answered "${r.answer}"`, unlisted }
  })
}
