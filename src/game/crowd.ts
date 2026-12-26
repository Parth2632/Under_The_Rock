import type { Topic } from '../day/types'
import { bandOf, BANDS } from './history'

/** One day's finished counts from the server. No player is named, or can be. */
export interface Counts {
  date: string
  players: number
  /** Players per total score. */
  totals: Record<string, number>
  /** Players who cracked each question, in order. */
  cracked: number[]
}
export type Points = { topic: Topic; points: number }[]

const ENOUGH = 20 // other players. With fewer, a share says more than we know.
const MOST_DOTS = 14 // in one layer, so the longest row fits the smallest phone

const isCount = (n: unknown, max = Infinity): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max
const isScore = (key: string) => /^\d{1,3}$/.test(key) && Number(key) <= 700 && Number(key) % 10 === 0
const add = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

/** The server's answer is checked before any of it reaches the page. */
export function isCounts(v: unknown, date: string): v is Counts {
  if (typeof v !== 'object' || v === null) return false
  const { date: of, players, totals, cracked } = v as Record<string, unknown>
  if (of !== date || !isCount(players) || typeof totals !== 'object' || totals === null) return false
  const each = Object.values(totals)
  return Object.keys(totals).every(isScore) && each.every((n) => isCount(n)) && add(each) === players &&
    Array.isArray(cracked) && cracked.length === 7 && cracked.every((n) => isCount(n, players))
}

/** How my score did today, and the question I should be proud of. Every line is true of real players. */
export function crowdLines({ players, totals, cracked }: Counts, mine: Points): string[] {
  const score = add(mine.map((m) => m.points))
  const others = players - 1
  if (others <= 0) return ['You are the first one out today.']
  if (others < ENOUGH) return [`${players} people so far today, and you are one of them.`]

  const lower = add(Object.entries(totals).map(([total, n]) => (Number(total) < score ? n : 0)))
  const share = Math.floor((lower / others) * 100)
  const same = (totals[score] ?? 1) - 1
  const first = share === 100 ? 'You got out further than everyone else today.'
    : share > 0 ? `You got out further than ${share}% of players today.`
    : same > 0 ? `${same} other ${same === 1 ? 'player' : 'players'} landed exactly where you did.`
    : 'The rock held on to you today.'

  const easiestLast = mine.map((m, i) => ({ ...m, share: cracked[i] / players })).sort((a, b) => a.share - b.share)
  const rare = easiestLast.find((q) => q.points > 0 && q.share <= .5)
  const percent = (part: number) => Math.round(part * 100)
  if (rare) return [first, `Only ${percent(rare.share) || 'a few in a thousand'}${percent(rare.share) ? '%' : ''} cracked “${rare.topic}”. You did.`]
  const hardest = easiestLast[0]
  if (hardest.share === 0) return [first, `Nobody has cracked “${hardest.topic}” yet.`]
  const missed = percent(1 - hardest.share)
  return missed > 0 ? [first, `“${hardest.topic}” beat the most people: ${missed}% missed it.`] : [first]
}

/** The other players in each layer, and how many dots to draw for them. I am left out, because I am the torch. */
export function rockOf({ totals }: Counts, score: number): { each: number; others: number[]; dots: number[] } {
  const others = BANDS.map(() => 0)
  for (const [total, n] of Object.entries(totals)) others[bandOf(Number(total))] += n
  others[bandOf(score)] = Math.max(0, others[bandOf(score)] - 1)
  const most = Math.max(...others)
  let each = 1
  for (let size = 1; most / each > MOST_DOTS; size *= 10) each = [1, 2, 5].map((n) => n * size).find((n) => most / n <= MOST_DOTS) ?? size * 10
  return { each, others, dots: others.map((n) => (n ? Math.max(1, Math.round(n / each)) : 0)) }
}
