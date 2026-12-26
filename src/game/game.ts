import type { Judged } from '../judge/judge'

export interface Result {
  points: number
  solved: boolean
  /** Name of the accepted answer, if solved. */
  answer?: string
  skipped?: true
}
export interface Game {
  phase: 'asking' | 'told' | 'out'
  index: number
  wrongs: number
  unlisted: number
  paidHints: 0 | 1 | 2
  freeHint: boolean
  /** Cleaned answers already used on this question, and a mark for each known-wrong answer they matched. */
  tried: string[]
  results: Result[]
  /** The player's time so far. Missing until the first letter is typed. */
  seconds?: number
}
export type Action = { type: 'answer'; judged: Judged; text: string } | { type: 'hint' } | { type: 'skip' } | { type: 'next' }

export const QUESTIONS = 7
export const TRIES = 3
/** What a skip adds to the time. Points stay out of it, because a skip already earns 0. */
export const SKIP_SECONDS = 30
const UNLISTED_FOR_FREE_HINT = 2
const POINTS = [100, 70, 40]

const freshQuestion = { wrongs: 0, unlisted: 0, paidHints: 0 as const, freeHint: false, tried: [] }

/** Points for each of the seven questions, in order. */
export const pointsOf = (g: Game): number[] => Array.from({ length: QUESTIONS }, (_, i) => g.results[i]?.points ?? 0)

export const newGame = (): Game => ({ phase: 'asking', index: 0, ...freshQuestion, results: [] })

const openHint = (n: Game['paidHints']) => Math.min(2, n + 1) as Game['paidHints']
const finish = (g: Game, result: Result): Game => ({ ...g, phase: 'told', results: [...g.results, result] })

function answer(g: Game, judged: Judged, text: string): Game {
  if (judged.kind === 'right') {
    return finish(g, { points: POINTS[g.paidHints], solved: true, answer: judged.answer.name })
  }
  if (judged.kind === 'ask' || judged.kind === 'empty') return g
  // Repeating an answer is never punished, even in other words, and doesn't earn a free hint.
  // Cleaned answers have no "=", so a mark can't be mistaken for one.
  const marks = judged.kind === 'wrong' ? [text, `=${judged.answer.match[0]}`] : [text]
  if (marks.some((m) => g.tried.includes(m))) return g

  const tried = [...g.tried, ...marks]
  if (judged.kind === 'unlisted') {
    const unlisted = g.unlisted + 1
    return { ...g, tried, unlisted, freeHint: unlisted >= UNLISTED_FOR_FREE_HINT }
  }
  const after = { ...g, tried, wrongs: g.wrongs + 1, paidHints: openHint(g.paidHints) }
  return after.wrongs >= TRIES ? finish(after, { points: 0, solved: false }) : after
}

/** The next state of the game. Returns the same object if the action does nothing. */
export function play(g: Game, a: Action): Game {
  if (a.type === 'next') {
    if (g.phase !== 'told') return g
    if (g.index === QUESTIONS - 1) return { ...g, phase: 'out' }
    return { ...g, ...freshQuestion, phase: 'asking', index: g.index + 1 }
  }
  if (g.phase !== 'asking') return g
  if (a.type === 'skip') return { ...finish(g, { points: 0, solved: false, skipped: true }), seconds: (g.seconds ?? 0) + SKIP_SECONDS }
  if (a.type === 'hint') return g.paidHints === 2 ? g : { ...g, paidHints: openHint(g.paidHints) }
  return answer(g, a.judged, a.text)
}

export const clockText = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
export const skips = (g: Game): number => g.results.filter((r) => r.skipped).length
export const score = (g: Game): number => g.results.reduce((sum, r) => sum + r.points, 0)
export const cracked = (g: Game): number => g.results.filter((r) => r.solved).length
