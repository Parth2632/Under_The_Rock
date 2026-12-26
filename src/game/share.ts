import { categories, cracked, QUESTIONS, score, type Game, type Result } from './game'

export const daysOut = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'} out of the rock`
export const categoryText = (g: Game): string => categories(g).map(([name, n]) => `${n} ${name}`).join(', ')

const square = (r: Result) => (r.solved ? { Common: '🟨', Uncommon: '🟧', Rare: '🟪' }[r.category ?? 'Common'] : r.skipped ? '⏭️' : r.late ? '⌛' : '⬛')

/** A result to post. It shows no answers. */
export function shareText(g: Game, daysPlayed: number): string {
  return ['Under the Rock', g.results.map(square).join(''), `${cracked(g)} of ${QUESTIONS} cracked, ${score(g)} points`, categoryText(g), daysOut(daysPlayed)].filter(Boolean).join('\n')
}
