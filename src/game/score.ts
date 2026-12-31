import type { DayScore } from './history'

/* How many of the five choices were right in each story, written in the points the server accepts. This way another device can show the result too. */
const MARKS = [0, 10, 20, 30, 40, 100], FIRST = '2026-12-30' // the first day of the picture stories. Points from before are from another game.
export const toScore = (rights: number[]): DayScore => Object.fromEntries(rights.map((n, i) => [`Story ${i + 1}`, MARKS[n] ?? 0]))
export function fromScore(date: string, score: DayScore | undefined, stories: number): number[] | null {
  const parts = Array.from({ length: stories }, (_, i) => MARKS.indexOf(score?.[`Story ${i + 1}`] ?? -1))
  return date >= FIRST && Object.keys(score ?? {}).length === stories && parts.every((n) => n >= 0) ? parts : null
}
