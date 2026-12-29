import { useEffect, useRef, useState, type ReactNode } from 'react'
import { STORIES, type Day } from '../day/types'
import { FINDS, relic } from '../dig/finds'
import { nextFind, nth } from '../dig/round'
import type { Account } from '../game/account'
import type { Crowd } from '../game/crowdLink'
import { dareLink, dareResult } from '../game/dare'
import { nearBest, type History } from '../game/history'
import { hitsOf, isPerfect, rightIn, score, type Game, type Result } from '../game/rules'
import { daysOut, shareText } from '../game/share'
import { CrowdCurve } from './CrowdCurve'
import { KeepStreak } from './KeepStreak'
import { StreakStrip } from './StreakStrip'

const SOIL = ['#4d2b1b', '#572a1b', '#5f2519', '#2a4243', '#213738', '#1a2f31']
const Marks = ({ result }: { result: Result }) => <span className="marks" aria-hidden="true">{hitsOf(result.order).map((hit, i) => <i key={i} className={hit ? 'y' : ''} />)}</span>

/** A page that slides up over the ground. The focus goes to it, so a screen reader starts at the top. */
function Sheet({ label, head, button, children }: { label: string; head: ReactNode; button: ReactNode; children: ReactNode }) {
  const top = useRef<HTMLElement>(null)
  useEffect(() => top.current?.focus({ preventScroll: true }), [])
  return (
    <main className="sheet" aria-label={label} ref={top} tabIndex={-1}>
      <header className="head">{head}</header>
      <div className="scroll" tabIndex={0} role="region" aria-label={label}>{children}</div>
      {button}
    </main>
  )
}

/** What really happened, with the source, after each story. */
export function Told({ day, game, story, onNext }: { day: Day; game: Game; story: number; onNext: () => void }) {
  const { question, steps, sources } = day.stories[story], result = game.results[story]
  const over = game.phase === 'out'
  return (
    <Sheet key={story} label="What really happened"
      head={<><h2>{question}</h2><p><Marks result={result} />{rightIn(result.order)} of 6 right</p></>}
      button={<button type="button" className="btn" onClick={onNext}>{over ? 'Back to your day' : story < STORIES - 1 ? 'Dig deeper' : 'See your day'}</button>}
    >
      <ol>
        {steps.map((s, i) => {
          const at = result.order.indexOf(i)
          return (
            <li key={i} style={{ animationDelay: `${i * 45}ms` }}>
              {s.link && <span className="so">{s.link}</span>}
              <div className="ev" style={{ background: SOIL[i] }}>
                <small><span>{s.when}</span><span className={at === i ? 'ok' : 'no'}>{at === i ? 'You got it' : `You put this ${nth(at)}`}</span></small>
                <h3>{s.card}</h3>
                <p>{s.note}</p>
              </div>
            </li>
          )
        })}
      </ol>
      {!over && story < STORIES - 1 && <p className="next">Further down: {day.stories[story + 1].about}.</p>}
      <p className="src">Where this story comes from: {sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>)}</p>
    </Sheet>
  )
}

interface EndProps { day: Day; game: Game; today: string; repeat: boolean; dare: number | null; days: string[]; history: History; crowd: Crowd | null; account: Account | null; onRead: (story: number) => void }

/** The end of the day: how deep, what was found, everyone's scores, the streak and a dare for a friend. */
export function End({ day, game, today, repeat, dare, days, history, crowd, account, onRead }: EndProps) {
  const [shared, setShared] = useState(''), [byHand, setByHand] = useState('')
  // Signing in again comes first when it's needed. A login that works is only housekeeping, so it waits at the end.
  // Chosen once, so it doesn't jump to another place while someone signs in.
  const [early] = useState(() => account !== null && (account.state().status === 'ended' || (days.length >= 3 && account.state().status === 'out')))
  const keep = account && <KeepStreak account={account} asks={early} />
  const depth = score(game), found = FINDS.map(([at, name], i) => ({ at, name, i })).filter((f) => f.at <= depth)
  const close = nearBest(depth, history, day.date)
  const share = async () => {
    const text = shareText(game, days.length, dareLink(location.origin + location.pathname, day.date, depth))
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
  return (
    <Sheet label="Your day" head={<h2>You dug down</h2>} button={<button type="button" className="btn" onClick={share}>{shared || 'Challenge a friend'}</button>}>
      <p className="big">{depth} m</p>
      <p className="below">{nextFind(depth, 'only ') ?? 'That is the very bottom. There is no more rock.'}</p>
      {repeat && <p className="below">These were backup stories. New ones come every day.</p>}
      {dare !== null && <p className="below">{dareResult(depth, dare)}</p>}
      {close && <p className="below">{close}</p>}
      {byHand && <textarea className="by-hand" readOnly value={byHand} aria-label="Your result, to copy" onFocus={(e) => e.target.select()} />}
      {found.length > 0 && <ul className="finds" aria-label="What you dug up">{found.map(({ name, i }) => <li key={name}><img src={relic(i)} alt={name} /></li>)}</ul>}
      {early && keep}
      {crowd && <CrowdCurve crowd={crowd} date={day.date} mine={day.stories.map((s, i) => ({ about: s.about, points: game.results[i].points, perfect: isPerfect(game.results[i]) }))} />}
      <StreakStrip today={today} days={days} />
      <h3 className="again">Read the stories again</h3>
      <div className="days">
        {day.stories.map((s, i) => (
          <button type="button" key={s.id} onClick={() => onRead(i)}><span>{s.about}</span><Marks result={game.results[i]} /><small>{rightIn(game.results[i].order)} of 6</small></button>
        ))}
      </div>
      <p className="small-print">{daysOut(days.length)}. Three new stories come at midnight.</p>
      {!early && keep}
    </Sheet>
  )
}
