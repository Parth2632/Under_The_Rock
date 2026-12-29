import { STORIES } from '../day/types'
import { mostFor, type Game } from './rules'

/** The names a day's points are saved under. The first seven are from the old game, whose days still count for the streak. */
export const PARTS = Array.from({ length: STORIES }, (_, i) => `Story ${i + 1}`)
const OLD_PARTS = ['Fun', 'India', 'Money and you', 'World', 'Politics and civics', 'Science and tech', 'This day in history']
/** Every score one part can have, in this game and the old one. The server checks the same list. */
export const POINTS = [0, 10, 20, 30, 40, 70, 80, 100]

export type DayScore = Record<string, number>
/** Finished days, by the date inside the day file. */
export type History = Record<string, DayScore>

export const scoreOf = (g: Game): DayScore => Object.fromEntries(g.results.map((r, i) => [PARTS[i], r.points]))
const storiesOf = (day: DayScore) => PARTS.filter((part) => part in day)

const NEAR = 30 // metres

/** How near this day came to the player's best one. Only when it's true, and only against days with as many stories. */
export function nearBest(depth: number, history: History, date: string, stories: number): string | null {
  const others = Object.entries(history).flatMap(([d, day]) => (d === date || storiesOf(day).length !== stories ? [] : storiesOf(day).reduce((sum, part) => sum + day[part], 0)))
  if (!others.length || !depth) return null
  const gap = Math.max(...others) - depth
  if (gap < 0) return `Your deepest day yet, by ${-gap} m.`
  if (gap === 0) return depth === mostFor(stories) ? 'All the way down, again.' : 'Level with your deepest day.'
  return gap <= NEAR ? `Only ${gap} m from your deepest day.` : null
}

export const isDayScore = (v: unknown): v is DayScore =>
  typeof v === 'object' && v !== null && !Array.isArray(v) &&
  Object.entries(v).every(([part, points]) => (PARTS.includes(part) || OLD_PARTS.includes(part)) && Number.isInteger(points) && points >= 0 && points <= 100)
