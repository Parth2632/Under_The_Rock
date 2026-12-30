import { useEffect, useMemo, useState } from 'react'
import { cardPics } from '../story/pics'
import { artBox } from '../story/things'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { choiceLine, hush } from '../story/voice'
import { Said, useLang, useSaidChoice } from './lang'
import { TopButtons } from './SoundButton'

interface Props { story: StoryFile; sound: StorySound; /** 0, 1, or -1 for skipped. */ onPick: (pick: number) => void; onNext: () => void }
/** One question about yesterday's story, because remembering a thing keeps it longer than reading it again. No clock, no points. */
export function Recall({ story, sound, onPick, onNext }: Props) {
  const { ask, of, line } = story.recall, m = story.moments[of], [mine, setMine] = useState<number | null>(null)
  const { t, w, show, tell } = useLang(), says = mine === m.real ? t.remembered : t.other
  useEffect(() => { if (mine === null) void tell(ask, choiceLine(m, t)); else void tell(says, line); return hush }, [mine, ask, line, says, m, t, tell])
  const said = useSaidChoice(choiceLine(m, t), m.choices[0])
  const pics = useMemo(() => cardPics([m], artBox(story.drawings))[0], [story, m])
  const pick = (i: number) => { if (mine !== null) return; sound.play('click'); setMine(i); onPick(i) }
  return (
    <section className="full recall" aria-label={w.yesterday}>
      <div className="top"><i /><TopButtons sound={sound} /></div>
      <div className="head"><p>{w.yesterday}</p><h2><Said line={ask} /></h2></div>
      <div className={`two${mine === null ? '' : ' wait'}`}>
        {m.choices.map((c, i) => (
          <button type="button" key={c} aria-disabled={mine !== null} data-quiet={mine === null ? undefined : ''} className={mine === null ? (said === i ? 'said' : '') : `${i === mine ? 'mine' : ''} ${i === m.real ? 'real' : ''}`} onClick={() => pick(i)}>
            <i style={{ backgroundImage: `url(${pics[i]})` }} /><span>{show(c)}</span>{mine === i && <em>{w.you}</em>}
          </button>
        ))}
      </div>
      <div className="answer" aria-live="polite">{mine !== null && <><strong><Said line={says} /></strong><p><Said line={line} /></p></>}</div>
      {mine === null ? <button type="button" className="skip" onClick={() => { onPick(-1); onNext() }}>{w.skip}</button> : <button type="button" className="btn" onClick={onNext}>{w.day}</button>}
    </section>
  )
}
