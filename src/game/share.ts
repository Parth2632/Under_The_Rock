import { categories, cracked, QUESTIONS, score, type Game, type Result } from './game'

export const daysOut = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'} out of the rock`
export const categoryText = (g: Game): string => categories(g).map(([name, n]) => `${n} ${name}`).join(', ')

const square = (r: Result) => (r.solved ? { Common: '🟨', Uncommon: '🟧', Rare: '🟪' }[r.category ?? 'Common'] : r.skipped ? '⏭️' : r.late ? '⌛' : '⬛')

/** A result to post. It shows no answers. With a link, it dares a friend to beat it. */
export function shareText(g: Game, daysPlayed: number, link?: string): string {
  return ['Under the Rock', g.results.map(square).join(''), `${cracked(g)} of ${QUESTIONS} cracked, ${score(g)} points`, categoryText(g), daysOut(daysPlayed), link && `Can you beat me? ${link}`].filter(Boolean).join('\n')
}
