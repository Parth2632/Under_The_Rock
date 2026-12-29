import { PIECES, STORIES } from '../day/types'

export const SECONDS = 120
/** Metres for one card in its place, for all six, and for all six after a knock that helped. */
const STEP = 10, PERFECT = 100, HELPED = 80
/** How deep a perfect day goes. */
export const mostFor = (stories: number): number => stories * PERFECT
export const MOST = mostFor(STORIES)

/** One finished story. `order` holds the steps from top to bottom, so step 0 belongs at the top. */
export interface Result { order: number[]; points: number; helped?: true; late?: true }
export interface Game {
  index: number
  /** Waiting to start, on the clock, dug and showing the story, or the whole day is over. */
  phase: 'ready' | 'play' | 'dug' | 'out'
  order: number[]
  /** Cards the knock found in their place. They stay. */
  solid: number[]
  knocked: boolean
  helped: boolean
  /** When the time is up. A moment, not a countdown, so a reload gives no extra time. */
  ends?: number
  results: Result[]
}

export const newGame = (): Game => ({ index: 0, phase: 'ready', order: [], solid: [], knocked: false, helped: false, results: [] })
export const hitsOf = (order: number[]): boolean[] => order.map((id, at) => id === at)
export const rightIn = (order: number[]): number => hitsOf(order).filter(Boolean).length
export const pointsFor = (order: number[], helped: boolean): number =>
  rightIn(order) === PIECES ? (helped ? HELPED : PERFECT) : rightIn(order) * STEP
export const score = (g: Game): number => g.results.reduce((sum, r) => sum + r.points, 0)
export const isPerfect = (r: Result): boolean => rightIn(r.order) === PIECES

/** Shuffled, with no card in its right place. */
export function mix(random: () => number = Math.random): number[] {
  for (;;) {
    const order = Array.from({ length: PIECES }, (_, i) => i)
    for (let i = PIECES - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]]
    }
    if (rightIn(order) === 0) return order
  }
}
/** `from` is when the cards have landed. */
export const begin = (g: Game, from: number): Game => (g.phase === 'ready' ? { ...g, phase: 'play', order: mix(), ends: from + SECONDS * 1000 } : g)

/** Moves a card to a place, going around the locked cards. */
export function place(order: number[], solid: number[], id: number, to: number): number[] {
  const slots = order.map((_, i) => i).filter((i) => !solid.includes(order[i]))
  const free = slots.map((i) => order[i]).filter((v) => v !== id)
  let best = 0
  slots.forEach((slot, i) => { if (Math.abs(slot - to) < Math.abs(slots[best] - to)) best = i })
  free.splice(best, 0, id)
  const out = [...order]
  slots.forEach((slot, i) => { out[slot] = free[i] })
  return out
}
const isOrder = (v: unknown): v is number[] => Array.isArray(v) && v.length === PIECES && [...v].sort().every((id, i) => id === i)
/** Takes a new order if it has the same six cards and the locked ones didn't move. */
export const move = (g: Game, order: number[]): Game =>
  g.phase === 'play' && isOrder(order) && g.solid.every((id) => order[id] === id) ? { ...g, order } : g

/** Once a story: finds the cards that are right, and locks them. */
export function knock(g: Game): Game {
  if (g.phase !== 'play' || g.knocked) return g
  const solid = g.order.filter((id, at) => id === at)
  return { ...g, solid, knocked: true, helped: solid.length < PIECES }
}
export const dig = (g: Game, late = false): Game => (g.phase !== 'play' ? g : {
  ...g, phase: 'dug',
  results: [...g.results, { order: g.order, points: pointsFor(g.order, g.helped), ...(g.helped ? { helped: true as const } : {}), ...(late ? { late: true as const } : {}) }],
})
export const next = (g: Game, stories: number): Game =>
  g.phase !== 'dug' ? g : g.index >= stories - 1 ? { ...g, phase: 'out' } : { ...newGame(), index: g.index + 1, results: g.results }

const isResult = (v: unknown): v is Result => {
  const r = v as Partial<Result> | null
  return typeof r === 'object' && r !== null && isOrder(r.order) && r.points === pointsFor(r.order, r.helped === true)
}
/** Saved games come from the device, so anything can be in them. */
export function isGame(v: unknown): v is Game {
  if (typeof v !== 'object' || v === null) return false
  const g = v as Partial<Game>
  if (!Number.isInteger(g.index) || g.index! < 0 || g.index! >= STORIES || !['ready', 'play', 'dug', 'out'].includes(g.phase as string)) return false
  if (!Array.isArray(g.results) || !g.results.every(isResult) || g.results.length !== g.index! + (g.phase === 'dug' || g.phase === 'out' ? 1 : 0)) return false
  if (!Array.isArray(g.solid) || typeof g.knocked !== 'boolean' || typeof g.helped !== 'boolean') return false
  if (g.phase === 'ready') return true
  return isOrder(g.order) && g.solid.every((id) => g.order![id as number] === id) && (g.phase !== 'play' || Number.isFinite(g.ends))
}
