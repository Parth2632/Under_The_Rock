import { todayInIndia } from '../src/day/loadDay'

/** Small rules for the daily run on GitHub, kept here so they can be tested. */
const after = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)

/** Tomorrow, or the day after if tomorrow is ready. `have` holds the days already published. */
export function dateToMake(now: Date, have: string[]): string | null {
  const today = todayInIndia(now)
  return [after(today, 1), after(today, 2)].find((d) => !have.includes(d)) ?? null
}

/** People may already be playing the backup day, so a day that has begun is never changed. */
export const tooLate = (date: string, now: Date) => date <= todayInIndia(now)
