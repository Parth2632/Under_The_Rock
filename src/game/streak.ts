/** What happened on one date: played, missed but forgiven, or simply not played. */
export type DayState = 'played' | 'forgiven' | 'away'
export interface Streak {
  /** Days played in the streak. A forgiven day is not counted. */
  length: number
  /** The last seven days, today last. */
  week: { date: string; state: DayState }[]
}

const DAY = 86_400_000
/** Two forgiven days must be at least this far apart, so any seven days hold at most one. */
const FORGIVE_EVERY = 7

const toNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY
const toDate = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)

/** Walks back from today. One missed day in any seven is forgiven, and the next miss ends the streak there. */
export function streakOn(today: string, dates: string[]): Streak {
  const end = toNumber(today)
  // Damaged dates become NaN, which fails the comparison too.
  const played = new Set(dates.map(toNumber).filter((day) => day <= end))
  const forgiven = new Set<number>()
  let length = 0
  let lastMiss = Infinity
  // Today can still be played, so it is never a miss.
  for (let day = played.has(end) ? end : end - 1; ; day--) {
    if (played.has(day)) { length++; continue }
    // A miss is only worth forgiving when there is an older day on the other side of it.
    if (lastMiss - day < FORGIVE_EVERY || !played.has(day - 1)) break
    if (length > 0) forgiven.add(day)
    lastMiss = day
  }
  const week = Array.from({ length: 7 }, (_, i) => end - 6 + i).map((day) => ({
    date: toDate(day),
    state: played.has(day) ? 'played' as const : forgiven.has(day) ? 'forgiven' as const : 'away' as const,
  }))
  return { length, week }
}
