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

export const isDayScore = (v: unknown): v is DayScore =>
  typeof v === 'object' && v !== null && !Array.isArray(v) &&
  Object.entries(v).every(([topic, points]) => (TOPICS as readonly string[]).includes(topic) && Number.isInteger(points) && points >= 0 && points <= 100)
