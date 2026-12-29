import { streakOn, type DayState } from '../game/streak'

const SAYS: Record<DayState, string> = { played: 'played', forgiven: 'missed, and forgiven', paused: 'no game', away: 'not played' }
const weekday = (date: string, size: 'short' | 'long') =>
  new Intl.DateTimeFormat('en-IN', { weekday: size, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))

/** Days in a row. It never says a streak was lost: the total above it stays, and a new one simply starts. */
export function StreakStrip({ today, days, pauses }: { today: string; days: string[]; pauses?: string[] }) {
  const { length, week } = streakOn(today, days, pauses)
  if (length < 2) return <p className="streak-start">Your streak starts today. You can miss one day in seven.</p>
  const missed = week.find((d) => d.state === 'forgiven')
  return (
    <section className="streak" aria-label="Your streak">
      <h3>{length}-day streak</h3>
      <ol className="week">
        {week.map(({ date, state }) => (
          <li key={date} className={`${state} ${date === today ? 'here' : ''}`} aria-label={`${weekday(date, 'long')}: ${SAYS[state]}`}>
            <i aria-hidden="true" /><span>{weekday(date, 'short')}</span>
          </li>
        ))}
      </ol>
      <p className="small-print">{missed ? `You missed ${weekday(missed.date, 'long')}. The rock forgives one day in seven.` : 'You can miss one day in seven and keep it.'}</p>
    </section>
  )
}
