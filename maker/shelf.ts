import { STORIES } from '../src/day/types'
import type { Draft } from './story'

/** Stories that passed every check but weren't needed yet, so a dull day still gets a good one. */
export interface Kept { story: Draft; since: string }
/** News goes stale. A funny old story doesn't. */
const NEWS_DAYS = 10, FUN_DAYS = 365
const age = (k: Kept, date: string) => (Date.parse(date) - Date.parse(k.since)) / 86_400_000
export const fresh = (shelf: Kept[], date: string, used: Set<string>) => shelf.filter((k) => age(k, date) <= (k.story.kind === 'news' ? NEWS_DAYS : FUN_DAYS) && !k.story.sources.some((s) => used.has(s.url)))

/** How far a story is from the difficulty we want: blind players right on about a third of the cards. */
const off = (s: Draft) => Math.abs((s.easy ?? 0) - 8)
/** Three for the day: news first, then a funny one, then the better of the rest. The newest wins, then what the testers would tell a friend, then the difficulty. Null when there aren't three. */
export function choose3(ready: Kept[], date: string): Draft[] | null {
  const best = [...ready].sort((a, b) => age(a, date) - age(b, date) || (b.story.tell ?? 0) - (a.story.tell ?? 0) || off(a.story) - off(b.story)).map((k) => k.story)
  const news = best.filter((s) => s.kind === 'news'), fun = best.filter((s) => s.kind === 'fun').sort((a, b) => (b.tell ?? 0) - (a.tell ?? 0) || off(a) - off(b))
  const picked = [news[0], fun[0], news[1] ?? fun[1], fun[1], fun[2], news[2]].filter((s, i, all): s is Draft => !!s && all.indexOf(s) === i).slice(0, STORIES)
  return picked.length === STORIES ? picked : null
}
