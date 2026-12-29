import { FEWEST, STORIES } from '../src/day/types'
import { rung, type Draft } from './story'

/** A new chapter shares its source with the first one, so there only its own id counts. */
const isUsed = (s: Draft, used: Set<string>) => used.has(s.id) || (!s.chapter && s.sources.some((x) => used.has(x.url)))
/** Stories that passed every check but weren't needed yet, so a dull day still gets a good one. */
export interface Kept { story: Draft; since: string }
/** News goes stale. A funny old story doesn't. */
const KEEPS = { news: 10, big: 30, fun: 365 }
const age = (k: Kept, date: string) => (Date.parse(date) - Date.parse(k.since)) / 86_400_000
export const fresh = (shelf: Kept[], date: string, used: Set<string>) => shelf.filter((k) => age(k, date) <= KEEPS[k.story.kind] && !isUsed(k.story, used))

/** How far a story is from the difficulty we want: blind players right on about a third of the cards. */
const off = (s: Draft) => Math.abs((s.easy ?? 0) - 8)
/** Five for the day: two fresh ones, two important ones and one funny one of any age, in turn, so nothing heavy comes twice in a row. What happened last wins, then the newest on the shelf, then what the testers would tell a friend, then the difficulty. Null when there aren't `fewest`. */
export function chooseDay(ready: Kept[], date: string, fewest = FEWEST): Draft[] | null {
  const step = (s: Draft) => rung(s.steps ?? [], date)
  const best = [...ready].sort((a, b) => step(a.story) - step(b.story) || age(a, date) - age(b, date) || (b.story.tell ?? 0) - (a.story.tell ?? 0) || off(a.story) - off(b.story)).map((k) => k.story)
  const news = best.filter((s) => s.kind === 'news'), big = best.filter((s) => s.kind === 'big'), fun = best.filter((s) => s.kind === 'fun').sort((a, b) => step(a) - step(b) || (b.tell ?? 0) - (a.tell ?? 0) || off(a) - off(b))
  // When one kind runs out, the others fill the day.
  const picked = [news[0], big[0], fun[0] ?? news[1], big[1] ?? news[1], fun[0] ? news[1] ?? fun[1] : news[2], ...news, ...fun, ...big].filter((s, i, all): s is Draft => !!s && all.indexOf(s) === i).slice(0, STORIES)
  return picked.length >= fewest ? picked : null
}
