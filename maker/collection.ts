import { PER_DAY, type Day, type Story } from '../src/day/types'
import { mixed } from './shelf'
import type { Draft } from './story'

/** Backup days carry old dates, and their stories were chosen because they don't get old. */
const isTimeless = (d: Day) => d.date < '2001'
const inOrder = (days: Day[]) => [...days].sort((a, b) => a.date.localeCompare(b.date))
const month = (date: string) => new Date(date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Each day with only the stories it told for the first time. */
export function firstTold(days: Day[]): Day[] {
  const seen = new Set<string>()
  return inOrder(days).map((d) => ({ ...d, stories: d.stories.filter((s) => !seen.has(s.id) && seen.add(s.id)) }))
}
/** Stories that may play again, the longest unplayed first. Important news and new chapters from a dated day stay out: the news may have moved on. */
export function collection(days: Day[]): Story[] {
  const played = new Map<string, string>()
  for (const d of inOrder(days)) for (const s of d.stories) played.set(s.id, d.date)
  return firstTold(days)
    .flatMap((d) => d.stories.filter((s) => !s.careful && !s.chapter && (isTimeless(d) || !s.important)).map((s) => (!isTimeless(d) && /\b(this|last|today|yesterday)\b/i.test(s.age) ? { ...s, age: month(d.date) } : s)))
    .sort((a, b) => played.get(a.id)!.localeCompare(played.get(b.id)!))
}
/** The fresh stories first, then enough from the collection to make a full day. */
export function dayWith(fresh: Draft[], days: Day[], date: string): Draft[] {
  const used = new Set(fresh.flatMap((s) => [s.id, ...s.sources.map((x) => x.url)]))
  const old = collection(days).filter((s) => !used.has(s.id) && !s.sources.some((x) => used.has(x.url)))
  return mixed([...fresh, ...old.slice(0, Math.max(0, PER_DAY - fresh.length)).map((s): Draft => ({ ...s, kind: s.important ? 'big' : 'fun', writer: 'our collection' }))], date)
}
