import type { Category } from '../day/types'
import type { Judged } from '../judge/judge'

export interface Result {
  points: number
  solved: boolean
  /** Name of the accepted answer, if solved. */
  answer?: string
  /** How rare that answer is. Missing on days made before categories. */
  category?: Category
  skipped?: true
  /** The time ran out. */
  late?: true
}
export interface Game {
  phase: 'asking' | 'told' | 'out'
  index: number
  results: Result[]
  /**
   * When this question's time is up, by the device's clock. Missing until the question starts.
   * A moment, not a number of seconds, so a refresh or a hidden page never gives time back.
   */
  ends?: number
}
export type Action = { type: 'start'; now: number } | { type: 'timeout'; now: number } | { type: 'answer'; judged: Judged } | { type: 'skip' } | { type: 'next' }

export const QUESTIONS = 7
/** For each question. */
export const SECONDS = 30
export const POINTS: Record<Category, number> = { Common: 40, Uncommon: 70, Rare: 100 }
const NO_CATEGORY = 100

export const newGame = (): Game => ({ phase: 'asking', index: 0, results: [] })

const finish = (g: Game, result: Result): Game => ({ ...g, phase: 'told', results: [...g.results, result] })
const nothing = { points: 0, solved: false }

/** Never more than a full turn, even if the device's clock was moved. */
export const secondsLeft = (g: Game, now: number): number => (g.ends === undefined ? SECONDS : Math.min(SECONDS, Math.max(0, (g.ends - now) / 1000)))

/** The next state of the game. Returns the same object if the action does nothing. One answer ends a question. */
export function play(g: Game, a: Action): Game {
  if (a.type === 'next') {
    if (g.phase !== 'told') return g
    if (g.index === QUESTIONS - 1) return { ...g, phase: 'out' }
    return { phase: 'asking', index: g.index + 1, results: g.results }
  }
  if (g.phase !== 'asking') return g
  if (a.type === 'start') return g.ends === undefined ? { ...g, ends: a.now + SECONDS * 1000 } : g
  if (a.type === 'timeout') return g.ends !== undefined && a.now >= g.ends ? finish(g, { ...nothing, late: true }) : g
  if (a.type === 'skip') return finish(g, { ...nothing, skipped: true })
  const { judged } = a
  if (judged.kind === 'ask' || judged.kind === 'empty') return g
  if (judged.kind !== 'right') return finish(g, nothing)
  const { name, category } = judged.answer
  return finish(g, { points: category ? POINTS[category] : NO_CATEGORY, solved: true, answer: name, ...(category && { category }) })
}

/** Points for each of the seven questions, in order. */
export const pointsOf = (g: Game): number[] => Array.from({ length: QUESTIONS }, (_, i) => g.results[i]?.points ?? 0)
export const score = (g: Game): number => g.results.reduce((sum, r) => sum + r.points, 0)
export const cracked = (g: Game): number => g.results.filter((r) => r.solved).length
/** How many answers of each category, rarest first. */
export const categories = (g: Game): [Category, number][] =>
  (['Rare', 'Uncommon', 'Common'] as const).map((c): [Category, number] => [c, g.results.filter((r) => r.category === c).length]).filter(([, n]) => n > 0)
