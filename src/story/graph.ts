import type { Chosen } from './chose'

/* The graph at the end of a day. It draws only real players: a hill when there are many, one block for each when there are few. */
const ENOUGH = 20 // other players, before a hill or a percentage says something
const add = (n: number[]) => n.reduce((a, b) => a + b, 0)
export interface Mine { /** How many I had right the first time today. */ right: number; of: number }
/** How many others are on the graph. My own play is on it too, unless an older page sent it without a score. */
export const othersIn = (c: Chosen | null | undefined, { right }: Mine): number => Math.max(0, add(c?.right ?? []) - (c?.right?.[right] ? 1 : 0))

/** Two heights for each score from 0 to the most, where 1 is the highest. Each player is a small bell and the hill is their sum, so it is never bent into a neat shape. */
export function hill(c: Chosen, mine: Mine): number[] | null {
  if (othersIn(c, mine) < ENOUGH) return null
  const bell = (gap: number) => Math.exp(-(gap ** 2) / 2), wide = mine.of + 1, scores = c.right!.slice(0, wide)
  // Score n sits in the middle of its column. The part of a bell that would pass either end is folded back.
  const heights = Array.from({ length: wide * 2 }, (_, i) => { const x = i / 2 + 0.25; return add(scores.map((n, score) => { const at = score + 0.5; return n * (bell(x - at) + bell(x + at) + bell(2 * wide - x - at)) })) }), top = Math.max(...heights)
  return heights.map((h) => h / top)
}
/** How I did next to the others: a percentage among many, a plain count among few. Someone in the lower half hears the usual score, never "worse than". */
export type Place = { kind: 'alone' } | { kind: 'best'; others: number } | { kind: 'count'; beat: number; others: number } | { kind: 'share'; percent: number } | { kind: 'usual'; score: number }
export function place(c: Chosen | null | undefined, mine: Mine): Place {
  const others = othersIn(c, mine); if (!c?.right || !others) return { kind: 'alone' }
  const beat = add(c.right.slice(0, mine.right))
  if (beat === others) return { kind: 'best', others }
  if (others < ENOUGH) return { kind: 'count', beat, others }
  return beat * 2 >= others ? { kind: 'share', percent: Math.floor((beat / others) * 100) } : { kind: 'usual', score: c.right.lastIndexOf(Math.max(...c.right)) }
}
