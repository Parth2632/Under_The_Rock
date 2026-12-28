import { useRef, useState } from 'react'
import type { Day } from '../day/types'
import { cracked, pointsOf, QUESTIONS, score, type Game, type Result } from '../game/game'
import { categoryText, daysOut, shareText } from '../game/share'
import { dareLink, dareResult } from '../game/dare'
import { scoreByTopic, soClose, type History } from '../game/history'
import type { Account } from '../game/account'
import type { Crowd } from '../game/crowdLink'
import { asAnswers, shownTo } from '../judge/judge'
import { AnswerName } from './AnswerName'
import { Board } from './Board'
import { CrowdCurve } from './CrowdCurve'
import { KeepStreak } from './KeepStreak'
import { Landing } from './Landing'
import { Picture } from './Picture'
import { Proof } from './Proof'
import { DayRock } from './Rock'
import { StreakStrip } from './StreakStrip'
import { TOPIC_LOOKS } from './topics'

interface ResultsProps { day: Day; game: Game; daysPlayed: number; today: string; days: string[]; history: History; repeat: boolean; crowd: Crowd | null; account: Account | null; /** A friend's score to beat. */ dare?: number | null }

const NONE: Result = { solved: false, points: 0 }
const longDate = (date: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))

function headline(n: number, points: number): [string, string] {
  if (n === QUESTIONS) {
    return [points >= 600 ? 'Local genius leaves rock, tells everyone' : 'Local person finally crawls out from under rock',
      'Family confused after subject brings up the news at dinner. Voluntarily.']
  }
  return [n >= 5 ? 'Person nearly out of rock, wants five more minutes' : 'Rock wins again, refuses to comment',
    'The rock says it is not worried. A rematch is set for tomorrow.']
}

export function Results({ day, game, daysPlayed, today, days, history, repeat, crowd, account, dare = null }: ResultsProps) {
  const [back, setBack] = useState(false)
  const [shared, setShared] = useState('')
  const [byHand, setByHand] = useState('')
  // Signing in again comes first when it's needed. A login that works is only housekeeping, so it waits at the end.
  // Chosen once, so it doesn't jump to another place while someone signs in.
  const [early] = useState(() => account !== null && (account.state().status === 'ended' || (daysPlayed >= 3 && account.state().status === 'out')))
  const keep = account && <KeepStreak account={account} asks={early} />
  const paper = useRef<HTMLDivElement>(null)
  const n = cracked(game), kinds = categoryText(game)
  const close = soClose(score(game), history, day.date)
  const [head, story] = headline(n, score(game))

  const share = async () => {
    const text = shareText(game, daysPlayed, dareLink(location.origin + location.pathname, day.date, score(game)))
    try {
      if (navigator.share) { await navigator.share({ text }); return }
      await navigator.clipboard.writeText(text)
      setShared('Copied, now paste it')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // they closed the share menu
      setShared('Copy it from the box')
      setByHand(text)
    }
    setTimeout(() => setShared(''), 2200)
  }
  // The fact also gets focus, so its tint shows which one opened and a screen reader reads it.
  const toFact = (id: string) => {
    const page = paper.current, fact = page?.querySelector<HTMLElement>(`[data-fact="${id}"]`)
    if (!page || !fact) return
    fact.querySelector('details')!.open = true // before measuring, because it grows
    fact.focus({ preventScroll: true })
    // scrollIntoView would scroll the whole game too, and push the header off the screen.
    const at = fact.getBoundingClientRect(), view = page.getBoundingClientRect()
    page.scrollTo?.({ top: page.scrollTop + at.top - view.top - (view.height - at.height) / 2, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  const flip = () => { setBack(!back); paper.current?.scrollTo?.(0, 0) }

  return (
    <main className="results">
      <div className="paper" ref={paper} tabIndex={0} aria-label="Your day">
        <p className="masthead">The Daily Rock</p>
        <p className="edition"><span>{longDate(today)}</span><span>{daysOut(daysPlayed)}</span></p>
        {repeat && <p className="repeat">A day from our backup, not today's news</p>}
        {back ? (
          <>
            <h2>Every accepted answer</h2>
            {day.questions.map((q, i) => (
              <section key={q.id} className="answers">
                <h3>{q.text}</h3>
                {q.hook ? <Board accepted={shownTo(q, game.results[i]?.found, asAnswers(game.results[i]?.extra))} found={game.results[i]?.found} whole /> : q.accepted.map((a) => (
                  <div key={a.name}><AnswerName name={a.name} category={a.category} /><Proof label={a.proof} sources={a.sources ?? []} /></div>
                ))}
              </section>
            ))}
          </>
        ) : (
          <>
            <div className="lead">
              <DayRock pieces={day.questions.map((q, i) => (game.results[i]?.solved ? TOPIC_LOOKS[q.topic].light : null))} />
              <h2>{head}</h2>
              <p>{story}</p>
            </div>
            <p className="result">{n} of {QUESTIONS} cracked, {score(game)} points</p>
            {dare !== null && <p className="dare">{dareResult(score(game), dare)}</p>}
            {close && <p className="close">{close}</p>}
            {kinds && <p className="kinds">{kinds}. These are our estimates until enough people have played.</p>}
            <ul className="tiles" aria-label="Your seven topics">
              {day.questions.map((q, i) => {
                const { solved, points, skipped, late } = game.results[i] ?? NONE
                const missed = skipped ? 'skipped' : late ? 'out of time' : 'missed'
                return (
                  <li key={q.id}>
                    <button type="button" className={solved ? '' : 'missed'} style={{ background: solved ? TOPIC_LOOKS[q.topic].band : TOPIC_LOOKS[q.topic].card, color: solved ? '#fff' : TOPIC_LOOKS[q.topic].band }}
                      aria-label={`${q.topic}: ${solved ? `${points} points` : missed}. Read the fact`} onClick={() => toFact(q.id)}>
                      <Picture name={q.picture} />{points}
                    </button>
                  </li>
                )
              })}
            </ul>
            {crowd && <CrowdCurve crowd={crowd} date={day.date} mine={pointsOf(game).map((points, i) => ({ topic: day.questions[i].topic, points }))} />}
            <StreakStrip today={today} days={days} />
            {early && keep}
            <Landing today={history[day.date] ?? scoreByTopic(day.questions.map((q) => q.topic), game)} history={history} />
            <h3>What you know now</h3>
            <ul className="facts">
              {day.questions.map((q, i) => (
                <li key={q.id} data-fact={q.id} tabIndex={-1} className={game.results[i]?.solved ? '' : 'missed'}>
                  <details>
                    <summary><b style={{ color: TOPIC_LOOKS[q.topic].band }}><Picture name={q.picture} /></b><span>{q.fact}</span></summary>
                    <a href={q.factSource.url} target="_blank" rel="noreferrer">{q.factSource.title}</a>
                  </details>
                </li>
              ))}
            </ul>
            {day.biasGap && (
              <>
                <h3>Same story, different gaps</h3>
                <p>{day.biasGap.story}</p>
                {day.biasGap.reports.map((r) => (
                  <p key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a> left out {r.leftOut}.</p>
                ))}
              </>
            )}
            {!early && keep}
            <p className="tomorrow">The next day opens at midnight, India time.</p>
          </>
        )}
      </div>
      {byHand && <textarea className="by-hand" readOnly autoFocus rows={4} aria-label="Your day, to copy" value={byHand} onFocus={(e) => e.target.select()} />}
      <button type="button" className="main wide" onClick={share}>{shared || 'Challenge a friend'}</button>
      <button type="button" className="wide" onClick={flip}>{back ? 'Front page' : 'Accepted answers'}</button>
    </main>
  )
}
