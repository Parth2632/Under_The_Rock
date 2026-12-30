import { streakOn } from '../game/streak'
import { inLook, langOf, type Look } from '../story/words'
import { DOOR } from './doorWords'

export const weekday = (date: string, size: 'short' | 'long', lang: Look) =>
  inLook(new Intl.DateTimeFormat(`${size === 'short' && lang === 'roman' ? 'en' : langOf(lang)}-IN`, { weekday: size, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)), lang)

/** Days in a row. It never says a streak was lost: the total above it stays, and a new one simply starts. */
export function StreakStrip({ today, days, pauses, lang = 'en' }: { today: string; days: string[]; pauses?: string[]; lang?: Look }) {
  const t = DOOR[lang]
  const { length, week } = streakOn(today, days, pauses)
  if (length < 2) return <p className="streak-start">{t.starts}</p>
  const missed = week.find((d) => d.state === 'forgiven')
  return (
    <section className="streak" aria-label={t.streak}>
      <h3>{t.days(length)}</h3>
      <ol className="week">
        {week.map(({ date, state }) => (
          <li key={date} className={`${state} ${date === today ? 'here' : ''}`} aria-label={`${weekday(date, 'long', lang)}: ${t[state]}`}>
            <i aria-hidden="true" /><span>{weekday(date, 'short', lang)}</span>
          </li>
        ))}
      </ol>
      <p className="small-print">{missed ? t.missed(weekday(missed.date, 'long', lang)) : t.canMiss}</p>
    </section>
  )
}
