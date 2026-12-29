import { FEWEST, PIECES, STORIES } from '../day/types'
import { MOST, mostFor } from './rules'

/** One day's finished counts from the server. No player is named, or can be. */
export interface Counts {
  date: string
  players: number
  /** Players per depth, in metres. */
  totals: Record<string, number>
  /** Players who got all six in each story, in order. */
  perfect: number[]
}
export type Mine = { about: string; points: number; perfect: boolean }[]

const ENOUGH = 20 // other players. With fewer, a share says more than we know.
const SMOOTH = 25 // metres. How far one player's depth spreads along the curve.
/** The curve has one point for every 10 metres. */
export const POINT = 10

const isCount = (n: unknown, max = Infinity): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max
const isDepth = (key: string) => /^\d{1,3}$/.test(key) && Number(key) <= MOST && Number(key) % POINT === 0
const add = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

/** The server's answer is checked before any of it reaches the page. */
export function isCounts(v: unknown, date: string): v is Counts {
  if (typeof v !== 'object' || v === null) return false
  const { date: of, players, totals, perfect } = v as Record<string, unknown>
  if (of !== date || !isCount(players) || typeof totals !== 'object' || totals === null) return false
  const each = Object.values(totals)
  return Object.keys(totals).every(isDepth) && each.every((n) => isCount(n)) && add(each) === players &&
    Array.isArray(perfect) && perfect.length >= FEWEST && perfect.length <= STORIES && perfect.every((n) => isCount(n, players))
}

/** How deep I got next to everyone today, and the story to be proud of. Every line is true of real players. */
export function crowdLines({ players, totals, perfect }: Counts, mine: Mine): string[] {
  const depth = add(mine.map((m) => m.points)), others = players - 1
  if (others <= 0) return ['You are the first one down today.']
  if (others < ENOUGH) return [`${players} people have dug so far today, and you are one of them.`]

  const higher = add(Object.entries(totals).map(([total, n]) => (Number(total) < depth ? n : 0)))
  const share = Math.min(100, Math.floor((higher / others) * 100)) // my other device can be one of them
  const same = (totals[depth] ?? 1) - 1
  const first = share === 100 ? 'You dug deeper than everyone else today.'
    : share > 0 ? `You dug deeper than ${share}% of players today.`
    : same > 0 ? `${same} other ${same === 1 ? 'player' : 'players'} stopped exactly where you did.`
    : 'The rock won today.'

  const hardestFirst = mine.map((m, i) => ({ ...m, share: (perfect[i] ?? 0) / players })).sort((a, b) => a.share - b.share)
  const percent = (part: number) => Math.round(part * 100)
  const rare = hardestFirst.find((s) => s.perfect && s.share <= .5)
  if (rare) return [first, `Only ${percent(rare.share) ? `${percent(rare.share)}%` : 'a few in a thousand'} got all ${PIECES} in “${rare.about}”. You did.`]
  const hardest = hardestFirst[0], missed = percent(1 - hardest.share)
  if (hardest.share === 0) return [first, `Nobody has got all ${PIECES} in “${hardest.about}” yet.`]
  return missed > 0 ? [first, `“${hardest.about}” beat the most people: ${missed}% missed at least one.`] : [first]
}

/**
 * The shape of everyone's depths, from 0 to the bottom of the day in steps of 10, where 1 is the highest point.
 * Each player is a small bell and the curve is their sum (a kernel density estimate). It is never bent into a neat bell.
 */
export function curveOf({ players, totals }: Counts, stories: number): number[] | null {
  if (players - 1 < ENOUGH) return null
  const most = mostFor(stories), stops = Object.entries(totals).map(([total, n]) => [Math.min(most, +total), n]) // anyone can send a number, so none may leave the picture
  const bell = (gap: number) => Math.exp(-((gap / SMOOTH) ** 2) / 2)
  const heights = Array.from({ length: most / POINT + 1 }, (_, i) => {
    const x = i * POINT
    // The part of a bell that would pass either end is folded back, or the ends would look emptier than they are.
    return add(stops.map(([total, n]) => n * (bell(x - total) + bell(x + total) + bell(2 * most - x - total))))
  })
  const top = Math.max(...heights)
  return heights.map((h) => h / top)
}
