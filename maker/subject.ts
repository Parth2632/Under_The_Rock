import { telling } from './currents'
import type { PastDay } from './gate'

/** Offices and words that sit in many titles on the same site. They say who wrote it, not what it is about. */
const OFFICE = new Set(['nasa', 'space', 'reserve', 'bank', 'united', 'nation', 'agency', 'research', 'article', 'mission', 'science'])
/** Days that must pass between two questions on one subject, and how often it may come in a month. Our guesses: change them after real days. */
const BETWEEN = 3, A_MONTH = 3, MONTH = 30
const days = (from: string, to: string) => Math.abs(Date.parse(to) - Date.parse(from)) / 86_400_000

/** Two shared telling words. It is a guess, and a wrong guess only skips one story. */
export function sameSubject(a: string, b: string): boolean {
  const mine = telling(a)
  return [...telling(b)].filter((w) => mine.has(w) && !OFFICE.has(w)).length >= 2
}

/** A big subject comes back on another day with a new angle, never two days in a row. */
export function rested(title: string, past: PastDay[], date: string): boolean {
  const same = past.filter((p) => days(p.date, date) <= MONTH && p.titles?.some((t) => sameSubject(t, title)))
  return same.length < A_MONTH && same.every((p) => days(p.date, date) > BETWEEN)
}
