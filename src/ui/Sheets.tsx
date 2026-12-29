import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Day } from '../day/types'
import { findsOf, relic } from '../dig/finds'
import { dayJoke } from '../dig/jokes'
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
function Sheet({ label, kind, head, aside, button, children }: { label: string; kind: 'told' | 'day'; head: ReactNode; aside?: ReactNode; button: ReactNode; children: ReactNode }) {
  const top = useRef<HTMLElement>(null)
  useEffect(() => top.current?.focus({ preventScroll: true }), [])
  return (
    <main className={`sheet ${kind}`} aria-label={label} ref={top} tabIndex={-1}>
      <header className="head">{head}</header>
      <div className="scroll" tabIndex={0} role="region" aria-label={label}>{children}</div>
      <footer className="foot">{aside}{button}</footer>
    </main>
  )
}

const ROOMY = '(min-width: 760px) and (min-height: 500px)' // the same rule as in styles.css
/** Is there room to show every event in full? A turned phone or a resized window changes the answer. */
const useRoomy = () => useSyncExternalStore(
  (changed) => { const m = window.matchMedia?.(ROOMY); m?.addEventListener('change', changed); return () => m?.removeEventListener('change', changed) },
  () => window.matchMedia?.(ROOMY).matches ?? false,
)

/** What really happened, on one screen. A big screen shows all six events in full. A phone shows six layers of ground, and a tap opens one. */
export function Told({ day, game, story, onNext }: { day: Day; game: Game; story: number; onNext: () => void }) {
  const { question, steps, sources } = day.stories[story], result = game.results[story]
  const over = game.phase === 'out', more = !over && story < day.stories.length - 1, roomy = useRoomy()
  const [open, setOpen] = useState(0)
  return (
    <Sheet label="What really happened" kind="told"
      head={<><h2>{question}</h2><p><Marks result={result} />{rightIn(result.order)} of 6 right</p></>}
      aside={<p className="src">From: {sources.map((x) => <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a>)}</p>}
      button={
        <button type="button" className="btn" onClick={onNext}>
          {over ? 'Back to your day' : more ? 'Dig deeper' : 'See your day'}
          {more && <small>Next: {day.stories[story + 1].about}</small>}
        </button>
      }
    >
      <ol className="layers">
        {steps.map((s, i) => {
          const at = result.order.indexOf(i), full = roomy || open === i
          return (
            <li key={i} className={`ev ${full ? 'full' : ''}`} style={{ background: SOIL[i] }}>
              <span className="so">{s.link || 'first'}</span>
              <h3>{roomy ? s.card : <button type="button" aria-expanded={full} onClick={() => setOpen(full && i < steps.length - 1 ? i + 1 : i)}>{s.card}</button>}</h3>
              <small hidden={!full}><span>{s.when}</span><span className={at === i ? 'ok' : 'no'}>{at === i ? 'You got it' : `You put this ${nth(at)}`}</span></small>
              <p hidden={!full}>{s.note}</p>
            </li>
          )
        })}
      </ol>
    </Sheet>
  )
}

interface EndProps { day: Day; game: Game; today: string; repeat: boolean; dare: number | null; days: string[]; pauses?: string[]; history: History; crowd: Crowd | null; account: Account | null; tab: number; onTab: (tab: number) => void; onRead: (story: number) => void }

/** The end of the day: how deep, what was found, everyone's scores, the streak and a dare for a friend. */
export function End({ day, game, today, repeat, dare, days, pauses, history, crowd, account, tab, onTab, onRead }: EndProps) {
  const [shared, setShared] = useState(''), [byHand, setByHand] = useState('')
  // Signing in again comes first when it's needed. A login that works is only housekeeping, so it waits at the end.
  // Chosen once, so it doesn't jump to another place while someone signs in.
  const [early] = useState(() => account !== null && (account.state().status === 'ended' || (days.length >= 3 && account.state().status === 'out')))
  const keep = account && <KeepStreak account={account} asks={early} />
  const count = day.stories.length, depth = score(game), found = findsOf(count).map(([at, name], i) => ({ at, name, i })).filter((f) => f.at <= depth)
  const close = nearBest(depth, history, day.date, count)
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
      onTab(0)
    }
    setTimeout(() => setShared(''), 2200)
  }
  const roomy = useRoomy(), tabs = ['Your dig', ...(crowd ? ['Everyone'] : []), 'Stories']
  // Housekeeping sits beside the button when there's room, and under the stories on a phone.
  const last = <><p className="small-print">{daysOut(days.length)}. New stories come at midnight.</p>{!early && keep}</>
  const pane = (name: string) => ({ className: 'pane', hidden: !roomy && tabs[Math.min(tab, tabs.length - 1)] !== name })
  return (
    <Sheet label="Your day" kind="day"
      head={<>
        <h2>You dug down</h2><p className="big">{depth} m</p>
        {!roomy && <nav className="tabs" aria-label="Your day">{tabs.map((name, i) => <button type="button" key={name} aria-pressed={i === Math.min(tab, tabs.length - 1)} onClick={() => onTab(i)}>{name}</button>)}</nav>}
      </>}
      aside={roomy && <div className="last">{last}</div>}
      button={<button type="button" className="btn" onClick={share}>{shared || 'Challenge a friend'}</button>}
    >
      <section {...pane('Your dig')}>
        <p className="joke">{dayJoke(depth, count)}</p>
        {found.length > 0 && <ul className="finds" aria-label="What you dug up">{found.map(({ name, i }) => <li key={name}><img src={relic(i)} alt={name} /></li>)}</ul>}
        <p className="below">{nextFind(depth, count, 'only ') ?? 'That is the very bottom. There is no more rock.'}</p>
        {repeat && <p className="below">These were backup stories. New ones come every day.</p>}
        {dare !== null && <p className="below">{dareResult(depth, dare)}</p>}
        {close && <p className="below">{close}</p>}
        {byHand && <textarea className="by-hand" readOnly value={byHand} aria-label="Your result, to copy" onFocus={(e) => e.target.select()} />}
        {early && keep}
        <StreakStrip today={today} days={days} pauses={pauses} />
      </section>
      {crowd && <section {...pane('Everyone')}><CrowdCurve crowd={crowd} date={day.date} mine={day.stories.map((s, i) => ({ about: s.about, points: game.results[i].points, perfect: isPerfect(game.results[i]) }))} /></section>}
      <section {...pane('Stories')}>
        <h3 className="again">Read the stories again</h3>
        <div className="days">
          {day.stories.map((s, i) => (
            <button type="button" key={s.id} onClick={() => onRead(i)}><span>{s.about}</span><small>{rightIn(game.results[i].order)} of 6</small></button>
          ))}
        </div>
        {!roomy && last}
      </section>
    </Sheet>
  )
}
