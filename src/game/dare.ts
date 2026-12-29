import { MOST } from './rules'

/** A link that opens the same three stories with a depth to beat. It holds the score and the day, never who sent it. */
export const dareLink = (page: string, day: string, score: number): string => `${page}?beat=${score}&day=${day}`

/** The score in a friend's link. Anyone can edit a link, so it's only a friendly number: it never goes to the server or the crowd curve. */
export function readDare(search: string, day: string): number | null {
  const link = new URLSearchParams(search), beat = link.get('beat') ?? ''
  if (link.get('day') !== day || !/^\d{1,3}$/.test(beat)) return null
  return +beat <= MOST && +beat % 10 === 0 ? +beat : null
}

export const dareResult = (mine: number, friend: number): string =>
  mine > friend ? `You dug deeper than your friend, ${mine} m to ${friend} m.` : mine === friend ? `You and your friend are level, at ${mine} m.` : `Your friend is still deeper, ${friend} m to ${mine} m.`
