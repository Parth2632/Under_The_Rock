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
/** What happened last wins, then the newest on the shelf, then what the testers would tell a friend, then the difficulty. */
const SAME_TODAY = 2, SAME_YESTERDAY = 1 // steps of age we give up, so the day isn't all films or all cricket
/** Puts stories in the order where neighbours differ most: never the same subject or two heavy ones, and from different times if we can. The first stays first. Five stories have only 24 such orders, so it tries them all. */
export function mixed(day: Draft[], date: string): Draft[] {
  const clash = (a: Draft, b: Draft) => (a.domain && a.domain === b.domain ? 10 : 0) + (a.kind === 'big' && b.kind === 'big' ? 5 : 0) + (rung(a.steps ?? [], date) === rung(b.steps ?? [], date) ? 1 : 0)
  let best = day, least = Infinity
  const go = (done: Draft[], left: Draft[], cost: number) => {
    if (!left.length) { if (cost < least) { best = done; least = cost } return }
    for (const s of left) go([...done, s], left.filter((x) => x !== s), cost + clash(done[done.length - 1], s))
  }
  if (day.length) go(day.slice(0, 1), day.slice(1), 0)
  return best
}
/** Five for the day: two fresh ones, two important ones and one funny one of any age, about different things. Null when there aren't `fewest`. */
export function chooseDay(ready: Kept[], date: string, fewest = FEWEST, yesterday: (string | undefined)[] = []): Draft[] | null {
  const step = (s: Draft) => rung(s.steps ?? [], date), tell = (a: Draft, b: Draft) => (b.tell ?? 0) - (a.tell ?? 0) || off(a) - off(b)
  const best = [...ready].sort((a, b) => step(a.story) - step(b.story) || age(a, date) - age(b, date) || tell(a.story, b.story)).map((k) => k.story)
  const left = { news: best.filter((s) => s.kind === 'news'), big: best.filter((s) => s.kind === 'big'), fun: best.filter((s) => s.kind === 'fun').sort((a, b) => step(a) - step(b) || tell(a, b)) }
  const day: Draft[] = []
  const cost = (s: Draft) => step(s) + (s.domain ? SAME_TODAY * day.filter((x) => x.domain === s.domain).length + (yesterday.includes(s.domain) ? SAME_YESTERDAY : 0) : 0)
  const take = (kind: Draft['kind']) => {
    const next = left[kind].reduce<Draft | null>((a, s) => (a && cost(a) <= cost(s) ? a : s), null)
    if (next && day.length < STORIES) { day.push(next); left[kind] = left[kind].filter((s) => s !== next) }
  }
  for (const kind of ['news', 'big', 'fun', 'big', 'news'] as const) take(kind)
  // When one kind runs out, the others fill the day.
  for (const kind of ['news', 'fun', 'big'] as const) while (left[kind].length && day.length < STORIES) take(kind)
  return day.length >= fewest ? mixed(day, date) : null
}
