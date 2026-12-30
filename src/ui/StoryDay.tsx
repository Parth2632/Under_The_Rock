import { useEffect, useState, type ReactNode } from 'react'
import { matched, type Picks } from '../story/trial'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { SoundButtons } from './SoundButton'
import { useLang } from './lang'
import { Recall } from './Recall'
import { StoryPlay, Told } from './StoryPlay'

interface Props { stories: StoryFile[]; /** Yesterday's story, for one question at the end. */ old?: StoryFile; sound: StorySound; saved: Picks; save: (picks: Picks) => void; /** Shown before the second story while nobody is signed in. */ gate?: ReactNode; /** Told once every story is finished. */ onDone?: (share: number) => void; /** Said on the first page to someone who played yesterday. */ hello?: string; /** The streak and the account, on the last page. */ foot?: ReactNode }
/** The stories of one day, one after the other, a question about yesterday, and the page at the end. */
export function StoryDay({ stories, old, sound, saved, save, gate, onDone, foot, hello }: Props) {
  const { t } = useLang()
  const whole = (p: Picks, s: StoryFile) => p[s.id]?.length === s.moments.length
  const [picks, setPicks] = useState(saved), [reading, setReading] = useState<StoryFile | null>(null)
  const [at, setAt] = useState(() => { const i = stories.findIndex((s) => !whole(saved, s)); return i < 0 ? stories.length : i })
  const keep = (next: Picks) => { setPicks(next); save(next) }
  const asked = old && `recall:${old.id}`, [ask, setAsk] = useState(!!asked && !saved[asked])
  const story = stories[at], next = stories[at + 1]
  const all = at >= stories.length
  const right = stories.reduce((n, s) => n + matched(s, picks[s.id]), 0), share = right / Math.max(1, stories.reduce((n, s) => n + s.moments.length, 0))
  useEffect(() => { if (all) onDone?.(share) }, [all, onDone, share])
  if (story && at > 0 && gate) return <>{gate}</>
  if (story) return <StoryPlay key={story.id} hello={at ? undefined : hello} later={at > 0} story={story} sound={sound} picks={picks[story.id] ?? []} onPick={(p) => keep({ ...picks, [story.id]: p })} button={next ? { says: t.next, small: next.about } : { says: t.day }} onNext={() => setAt(at + 1)} />

  if (old && asked && ask) return <div className="tale"><div className="app"><Recall story={old} sound={sound} onPick={(p) => keep({ ...picks, [asked]: [p] })} onNext={() => setAsk(false)} /></div></div>

  const each = stories.map((s) => matched(s, picks[s.id])), sum = each.reduce((a, b) => a + b, 0)
  return (
    <div className="tale"><div className="app">
      {reading ? <Told story={reading} picks={picks[reading.id]} button={{ says: t.back }} onNext={() => setReading(null)} /> : (
        <section className="full dayend" aria-label={t.yourDay}>
          <div className="top"><i /><SoundButtons sound={sound} /></div>
          <div className="head">
            <h2>{t.was}</h2>
            <p>{t.sum(sum, stories.length * 5)}</p>
            <div className="count" aria-hidden="true">{stories.flatMap((s) => s.moments.map((m, i) => <i key={s.id + m.say} className={picks[s.id][i] === m.real ? 'y' : ''} />))}</div>
          </div>
          <ul className="reread" aria-label={t.reread}>{stories.map((s, i) => <li key={s.id}><button type="button" onClick={() => setReading(s)}><span>{s.about[0].toUpperCase() + s.about.slice(1)}</span><small>{t.of5(each[i])}</small></button></li>)}</ul>
          {foot}
          <button type="button" className="btn" onClick={() => { keep(asked && picks[asked] ? { [asked]: picks[asked] } : {}); setAt(0) }}>{t.again}</button>
        </section>
      )}
    </div></div>
  )
}
