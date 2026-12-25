import { cracked, QUESTIONS, score, type Game } from './game'

export const daysOut = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'} out of the rock`

/** A result to post. It shows no answers. */
export function shareText(g: Game, daysPlayed: number): string {
  const squares = g.results.map((r) => (r.solved ? '🟨' : '⬛')).join('')
  return `Under the Rock\n${squares}\n${cracked(g)} of ${QUESTIONS} cracked, ${score(g)} points\n${daysOut(daysPlayed)}`
}
