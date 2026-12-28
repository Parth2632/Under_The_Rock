import type { Topic } from '../src/day/types'
import { TOPICS } from '../src/day/types'
import { isBig } from './currents'
import type { Candidate } from './draft'
import type { PastDay } from './gate'
import { rested } from './subject'

/**
 * The news shelf keeps official stories the papers also wrote about, so a dull day can use the big news of the month or year.
 * It holds our own official titles and the days we saw them in the news. The papers' headlines are never kept.
 */
export interface Kept { topic: Topic; title: string; url: string; posted: string | null; /** The day we first saw it, for pages without a date in the feed. */ first: string; /** Days the papers wrote about it. */ seen: string[] }

const WEEK = 7, MONTH = 30, YEAR = 365
/** One day can be a wrong match, so a story must be seen twice. Only one that stays in the news is kept for a year. Our guesses. */
const BIG = 2, HUGE = 7
/** Topics a day that may use older news, and how many stories each may try. */
const TOPICS_A_DAY = 2, TRIES = 3
const age = (k: Kept, date: string) => (Date.parse(date) - Date.parse(k.posted ?? k.first)) / 86_400_000
const stays = (k: Kept, date: string) => age(k, date) <= (k.seen.length >= HUGE ? YEAR : MONTH)

/** Adds today's big stories, counts the kept ones that are in the news again, and lets go of the old ones. */
export function remember(shelf: Kept[], found: Candidate[], headlines: string[], date: string): Kept[] {
  const have = new Set(shelf.map((k) => k.url))
  const fresh = found.filter((c) => c.kind === 'news' && !have.has(c.url)).map(({ topic, title, url, posted }): Kept => ({ topic, title, url, posted, first: date, seen: [] }))
  return [...shelf, ...fresh].map((k) => (isBig(k.title, headlines) ? { ...k, seen: [...new Set([...k.seen, date])] } : k)).filter((k) => k.seen.length && stays(k, date))
}

/** Too old to be fresh news, and big enough to come back. The biggest first. */
export const older = (shelf: Kept[], date: string): Candidate[] => shelf.filter((k) => age(k, date) > WEEK && k.seen.length >= BIG && stays(k, date))
  .sort((a, b) => b.seen.length - a.seen.length).map(({ topic, title, url, posted }) => ({ topic, title, url, posted, kind: 'big' }))

type Offers = Partial<Record<Topic, Candidate[]>>
/** Puts older news behind the fresh news of a topic, but only where no fresh story is in the papers. `taken` is how many topics already use it today. */
export function shelve(offers: Offers, shelf: Kept[], { date, past, dropped, taken }: { date: string; past: PastDay[]; dropped: Record<string, string[]>; taken: number }): Offers {
  const used = new Set(past.filter((p) => Math.abs(Date.parse(p.date) - Date.parse(date)) <= YEAR * 86_400_000).flatMap((p) => p.urls))
  const ready = older(shelf, date).filter((c) => !used.has(c.url) && !dropped[c.topic]?.includes(c.url) && rested(c.title, past, date))
  const dull = TOPICS.filter((t) => offers[t] && !offers[t].some((c) => c.big) && ready.some((c) => c.topic === t))
    .sort((a, b) => ready.findIndex((c) => c.topic === a) - ready.findIndex((c) => c.topic === b)).slice(0, Math.max(0, TOPICS_A_DAY - taken))
  return { ...offers, ...Object.fromEntries(dull.map((t) => {
    const news = offers[t]!.filter((c) => c.kind === 'news')
    return [t, [...news, ...ready.filter((c) => c.topic === t).slice(0, TRIES), ...offers[t]!.filter((c) => c.kind !== 'news')]]
  })) }
}
