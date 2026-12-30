import { useState } from 'react'
import { matched, type Picks } from '../story/trial'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { SoundButtons } from './SoundButton'
import { useLang } from './lang'
import { Recall } from './Recall'
import { StoryPlay, Told } from './StoryPlay'

interface Props { stories: StoryFile[]; /** Yesterday's story, for one question at the end. */ old?: StoryFile; sound: StorySound; saved: Picks; save: (picks: Picks) => void }
/** The stories of one day, one after the other, a question about yesterday, and the page at the end. */
export function StoryDay({ stories, old, sound, saved, save }: Props) {
  const { t } = useLang()
  const whole = (p: Picks, s: StoryFile) => p[s.id]?.length === s.moments.length
  const [picks, setPicks] = useState(saved), [reading, setReading] = useState<StoryFile | null>(null)
  const [at, setAt] = useState(() => { const i = stories.findIndex((s) => !whole(saved, s)); return i < 0 ? stories.length : i })
  const keep = (next: Picks) => { setPicks(next); save(next) }
  const asked = old && `recall:${old.id}`, [ask, setAsk] = useState(!!asked && !saved[asked])
  const story = stories[at], next = stories[at + 1]
  if (story) return <StoryPlay key={story.id} story={story} sound={sound} picks={picks[story.id] ?? []} onPick={(p) => keep({ ...picks, [story.id]: p })} button={next ? { says: t.next, small: next.about } : { says: t.day }} onNext={() => setAt(at + 1)} />

  if (old && asked && ask) return <div className="tale"><div className="app"><Recall story={old} sound={sound} onPick={(p) => keep({ ...picks, [asked]: [p] })} onNext={() => setAsk(false)} /></div></div>

  const all = stories.map((s) => matched(s, picks[s.id])), sum = all.reduce((a, b) => a + b, 0)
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
          <ul className="reread" aria-label={t.reread}>{stories.map((s, i) => <li key={s.id}><button type="button" onClick={() => setReading(s)}><span>{s.about[0].toUpperCase() + s.about.slice(1)}</span><small>{t.of5(all[i])}</small></button></li>)}</ul>
          <button type="button" className="btn" onClick={() => { keep(asked && picks[asked] ? { [asked]: picks[asked] } : {}); setAt(0) }}>{t.again}</button>
        </section>
      )}
    </div></div>
  )
}
