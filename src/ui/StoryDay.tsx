import { useState } from 'react'
import { matched, type Picks } from '../story/trial'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { SoundButtons } from './SoundButton'
import { StoryPlay, Told } from './StoryPlay'

interface Props { stories: StoryFile[]; sound: StorySound; saved: Picks; save: (picks: Picks) => void }
/** The stories of one day, one after the other, and the page at the end. */
export function StoryDay({ stories, sound, saved, save }: Props) {
  const whole = (p: Picks, s: StoryFile) => p[s.id]?.length === s.moments.length
  const [picks, setPicks] = useState(saved), [reading, setReading] = useState<StoryFile | null>(null)
  const [at, setAt] = useState(() => { const i = stories.findIndex((s) => !whole(saved, s)); return i < 0 ? stories.length : i })
  const keep = (next: Picks) => { setPicks(next); save(next) }
  const story = stories[at], next = stories[at + 1]
  if (story) return <StoryPlay key={story.id} story={story} sound={sound} picks={picks[story.id] ?? []} onPick={(p) => keep({ ...picks, [story.id]: p })} button={next ? { says: 'Next story', small: next.about } : { says: 'See your day' }} onNext={() => setAt(at + 1)} />

  const all = stories.map((s) => matched(s, picks[s.id])), sum = all.reduce((a, b) => a + b, 0)
  return (
    <div className="tale"><div className="app">
      {reading ? <Told story={reading} picks={picks[reading.id]} button={{ says: 'Back to your day' }} onNext={() => setReading(null)} /> : (
        <section className="full dayend" aria-label="Your day">
          <div className="top"><i /><SoundButtons sound={sound} /></div>
          <div className="head">
            <h2>That was your day</h2>
            <p>You did what really happened {sum} out of {stories.length * 5} times.</p>
            <div className="count" aria-hidden="true">{stories.flatMap((s) => s.moments.map((m, i) => <i key={s.id + m.say} className={picks[s.id][i] === m.real ? 'y' : ''} />))}</div>
          </div>
          <ul className="reread" aria-label="Read the stories again">{stories.map((s, i) => <li key={s.id}><button type="button" onClick={() => setReading(s)}><span>{s.about[0].toUpperCase() + s.about.slice(1)}</span><small>{all[i]} of 5</small></button></li>)}</ul>
          <button type="button" className="btn" onClick={() => { keep({}); setAt(0) }}>Play all again</button>
        </section>
      )}
    </div></div>
  )
}
