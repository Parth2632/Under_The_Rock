/** The points of the two older games. Nobody earns them any more, but days saved then still travel between a player's devices. */
const PARTS = ['Fun', 'India', 'Money and you', 'World', 'Politics and civics', 'Science and tech', 'This day in history', 'Story 1', 'Story 2', 'Story 3', 'Story 4', 'Story 5']
/** The server checks the same list. */
export const POINTS = [0, 10, 20, 30, 40, 70, 80, 100]

export type DayScore = Record<string, number>
export type History = Record<string, DayScore>

export const isDayScore = (v: unknown): v is DayScore =>
  typeof v === 'object' && v !== null && !Array.isArray(v) &&
  Object.entries(v).every(([part, points]) => PARTS.includes(part) && Number.isInteger(points) && points >= 0 && points <= 100)
