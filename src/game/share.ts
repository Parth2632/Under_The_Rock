import { hitsOf, score, type Game } from './rules'

export const daysOut = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'} out of the rock`

/** A result to post. It gives no story away. With a link, it dares a friend to dig deeper. */
export function shareText(g: Game, daysPlayed: number, link?: string): string {
  const rows = g.results.map((r) => hitsOf(r.order).map((hit) => (hit ? '🟨' : '🟫')).join(''))
  return [`Under the Rock: I dug ${score(g)} m`, ...rows, daysOut(daysPlayed), link && `Can you dig deeper? ${link}`].filter(Boolean).join('\n')
}
