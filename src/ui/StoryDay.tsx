import { useEffect, useState, type ReactNode } from 'react'
import { matched, type Picks } from '../story/load'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { Hello } from './How'
import { TopButtons } from './SoundButton'
import { goodbye } from '../story/host'
import { dareText, dareWords } from '../story/dare'
import { useLang } from './lang'
import { Recall } from './Recall'
import { StoryPlay, Told } from './StoryPlay'

interface Props { stories: StoryFile[]; /** Yesterday's story, for one question at the end. */ old?: StoryFile; sound: StorySound; saved: Picks; save: (picks: Picks) => void; /** Shown before the second story while nobody is signed in. */ gate?: ReactNode; /** Told once every story is finished. */ onDone?: (share: number, picks: number[][]) => void; /** Said on the first page to someone who played yesterday. */ hello?: string; /** The streak and the account, on the last page. */ foot?: ReactNode; /** Today, for the link to a friend. */ date?: string; /** A friend's score to beat. */ beat?: number | null; /** What others chose, when enough people played. */ crowd?: string | null; graph?: ReactNode; /** This device has not seen how the game works, so that comes first. */ fresh?: boolean; /** They have now. */ onMet?: () => void }
/** The stories of one day, one after the other, a question about yesterday, then the result, and a last page with the stories, tomorrow and the streak. */
export function StoryDay({ stories, old, sound, saved, save, gate, onDone, foot, hello, date = '', beat = null, crowd, graph, fresh, onMet }: Props) {
  const { t, w, show, lang, tell } = useLang(), [sent, setSent] = useState(''), [byHand, setByHand] = useState('')
  const whole = (p: Picks, s: StoryFile) => p[s.id]?.length === s.moments.length
  const [picks, setPicks] = useState(saved), [reading, setReading] = useState<StoryFile | null>(null), [more, setMore] = useState(false)
  const [at, setAt] = useState(() => { const i = stories.findIndex((s) => !whole(saved, s)); return i < 0 ? stories.length : i })
  const [met, setMet] = useState(!fresh)
  const keep = (next: Picks) => { setPicks(next); save(next) }
  const asked = old && `recall:${old.id}`, [ask, setAsk] = useState(!!asked && !saved[asked])
  const story = stories[at], next = stories[at + 1]
  const all = at >= stories.length
  const right = stories.reduce((n, s) => n + matched(s, picks[s.id]), 0), share = right / Math.max(1, stories.reduce((n, s) => n + s.moments.length, 0))
  const mine = stories.map((s) => picks[s.id] ?? []), told = JSON.stringify(mine)
  useEffect(() => { if (all) onDone?.(share, JSON.parse(told) as number[][]) }, [all, onDone, share, told])
  const bye = goodbye(share, date, lang), over = all && !ask
  useEffect(() => { if (over) void tell(bye) }, [over, bye, tell])
  const dare = async () => {
    const text = show(dareText(stories, mine, date, location.origin + location.pathname, lang))
    try {
      if (navigator.share) { await navigator.share({ text }); return }
      await navigator.clipboard.writeText(text); setSent(w.copied); setTimeout(() => setSent(''), 2500)
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) setByHand(text) } // AbortError: they closed the share menu
  }
  if (story && at > 0 && gate) return <>{gate}</>
  if (story && !met) return <Hello sound={sound} onDone={() => { setMet(true); onMet?.() }} />
  if (story) return <StoryPlay key={story.id} fresh={fresh && !at} before={at ? matched(stories[at - 1], picks[stories[at - 1].id]) : undefined} hello={at ? undefined : hello} later={at > 0} story={story} sound={sound} picks={picks[story.id] ?? []} onPick={(p) => keep({ ...picks, [story.id]: p })} button={next ? { says: t.next, small: next.about } : { says: t.day }} onNext={() => setAt(at + 1)} />

  if (old && asked && ask) return <div className="tale"><div className="app"><Recall story={old} sound={sound} onPick={(p) => keep({ ...picks, [asked]: [p] })} onNext={() => setAsk(false)} /></div></div>

  const each = stories.map((s) => matched(s, picks[s.id])), sum = each.reduce((a, b) => a + b, 0)
  const d = dareWords(lang), against = beat === null ? null : show(sum > beat ? d.won(sum, beat) : sum === beat ? d.level(sum) : d.lost(sum, beat))
  return (
    <div className="tale"><div className="app">
      {reading ? <Told story={reading} picks={picks[reading.id]} button={{ says: t.back }} onNext={() => setReading(null)} /> : (
        <section className="full dayend" aria-label={w.yourDay}>
          <div className="top"><i /><TopButtons sound={sound} /></div>
          {more ? <>
            <div className="head"><h2>{w.seeYou}</h2></div>
            <ul className="reread" aria-label={w.reread}>{stories.map((s, i) => <li key={s.id}><button type="button" onClick={() => setReading(s)}><span>{show(s.about[0].toUpperCase() + s.about.slice(1))}</span><small>{w.of5(each[i])}</small></button></li>)}</ul>
            {foot}
            <div className="ends"><button type="button" className="btn" onClick={() => setMore(false)}>{w.result}</button></div>
          </> : <>
            <div className="head">
              <h2>{show(bye)}</h2>
              <p>{w.sum(sum, stories.length * 5)}</p>
              <div className="count" aria-hidden="true">{stories.flatMap((s) => s.moments.map((m, i) => <i key={s.id + m.say} className={picks[s.id][i] === m.real ? 'y' : ''} />))}</div>
              {against && <p className="others">{against}</p>}
            </div>
            {graph}
            {crowd && <p className="others">{crowd}</p>}
            {byHand && <label className="byhand">{w.byHand}<textarea readOnly rows={3} value={byHand} onFocus={(e) => e.target.select()} /></label>}
            <div className="ends"><button type="button" className="btn" onClick={() => void dare()}>{sent || w.dare}</button><button type="button" className="skip" onClick={() => setMore(true)}>{w.more}</button></div>
          </>}
        </section>
      )}
    </div></div>
  )
}
/** The day was finished on another device, so there is nothing left to play here. */
export function Played({ sound, foot }: { sound: StorySound; foot: ReactNode }) {
  const { w } = useLang()
  return <div className="tale"><div className="app"><section className="full dayend"><div className="top"><i /><TopButtons sound={sound} /></div><div className="head"><h2>{w.once}</h2><p>{w.seeYou}</p></div>{foot}</section></div></div>
}
