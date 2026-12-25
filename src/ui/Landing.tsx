import { bandOf, BANDS, countBands, topicAverages, totalOf, type DayScore, type History } from '../game/history'

const DAYS_FOR_TOPICS = 3
const TALLEST = 84, FIRST_DAY = 40 // px

/** Where today's score landed among this player's own days, and which topics they are best at. */
export function Landing({ today, history }: { today: DayScore; history: History }) {
  const counts = countBands(history), most = Math.max(1, ...counts)
  const days = Object.keys(history).length
  const here = bandOf(totalOf(today))
  const topics = days >= DAYS_FOR_TOPICS ? topicAverages(history) : []
  const tallest = days > 1 ? TALLEST : FIRST_DAY // one bar alone says little, so it stays small
  const best = topics[0], last = topics.at(-1)
  return (
    <section className="landing" aria-label="Where you landed">
      <h3>You landed on: {BANDS[here]}</h3>
      <ol className="layers">
        {counts.map((n, i) => (
          <li key={BANDS[i]} className={i === here ? 'here' : ''} aria-label={`${BANDS[i]}: ${n} ${n === 1 ? 'day' : 'days'}${i === here ? ', today' : ''}`}>
            <b>{n || ''}</b>
            <i style={{ height: n ? Math.max(8, (n / most) * tallest) : 2 }} />
            <span>{BANDS[i]}</span>
          </li>
        ))}
      </ol>
      <p className="small-print">{days === 1 ? 'Your first day. The graph grows as you play.' : `Your ${days} days on this device. Each layer is 100 points.`}</p>
      {best && last && (
        <>
          <h3>Your topics</h3>
          {best.average > last.average && <p>Strongest: {best.topic}. Needs more light: {last.topic}.</p>}
          <ul className="topics">
            {topics.map(({ topic, average }) => (
              <li key={topic}><span>{topic}</span><i><i style={{ width: `${average}%` }} /></i><b>{average}</b></li>
            ))}
          </ul>
          <p className="small-print">Average points out of 100.</p>
        </>
      )}
    </section>
  )
}
