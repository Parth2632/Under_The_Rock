import { TOPICS, type Topic } from '../day/types'
import type { Game } from './game'

/** Points per topic for one finished day. */
export type DayScore = Partial<Record<Topic, number>>
/** Finished days, by the date inside the day file. */
export type History = Record<string, DayScore>

/** How far out of the rock a score gets you, 100 points per layer, deepest first. */
export const BANDS = ['Bedrock', 'Boulder', 'Rubble', 'Gravel', 'Pebble', 'Daylight', 'Sky'] as const

export const bandOf = (score: number): number => Math.max(0, Math.min(BANDS.length - 1, Math.ceil(score / 100) - 1))

export const totalOf = (day: DayScore): number => Object.values(day).reduce((a, b) => a + b, 0)

export const scoreByTopic = (topics: Topic[], g: Game): DayScore =>
  Object.fromEntries(topics.map((t, i) => [t, g.results[i]?.points ?? 0]))

/** Number of days that landed on each layer. */
export function countBands(history: History): number[] {
  const counts = BANDS.map(() => 0)
  for (const day of Object.values(history)) counts[bandOf(totalOf(day))]++
  return counts
}

/** Average points out of 100 for each topic played, best first. */
export function topicAverages(history: History): { topic: Topic; average: number }[] {
  return TOPICS.flatMap((topic) => {
    const points = Object.values(history).flatMap((day) => day[topic] ?? [])
    return points.length ? [{ topic, average: Math.round(points.reduce((a, b) => a + b, 0) / points.length) }] : []
  }).sort((a, b) => b.average - a.average)
}

const NEAR = 30 // the smallest step between two kinds of answer, so one better answer always covers it

/** How near this day came to the player's best day, or to the next layer. Only when it's true, and nothing otherwise. */
export function soClose(score: number, history: History, date: string): string | null {
  const others = Object.entries(history).filter(([d]) => d !== date).map(([, day]) => totalOf(day))
  if (others.length > 0 && score > 0) {
    const gap = Math.max(...others) - score
    if (gap < 0) return `Your best day yet, by ${-gap} points.`
    if (gap === 0) return 'Level with your best day.'
    if (gap <= NEAR) return `Only ${gap} points from your best day.`
  }
  const next = BANDS[bandOf(score) + 1]
  return score > 0 && next && bandOf(score + NEAR) > bandOf(score) ? `So close: one better answer and you were on ${next}.` : null
}

export const isDayScore = (v: unknown): v is DayScore =>
  typeof v === 'object' && v !== null && !Array.isArray(v) &&
  Object.entries(v).every(([topic, points]) => (TOPICS as readonly string[]).includes(topic) && Number.isInteger(points) && points >= 0 && points <= 100)
