import { useEffect, useState } from 'react'
import { todayInIndia } from './day/loadDay'
import { loadPauses, type Pause } from './day/pauses'
import { loadPicks, loadStories, savePicks } from './story/trial'
import type { StorySound } from './story/tune'
import type { StoryFile } from './story/types'
import { Paused } from './ui/Paused'
import { StoryDay } from './ui/StoryDay'

export interface StoryAppProps { names: string[]; sound: StorySound; load?: typeof loadStories; pauses?: typeof loadPauses }
/** The new game on trial. A paused day shows only its message, as in the live game. */
export default function StoryApp({ names, sound, load = loadStories, pauses = loadPauses }: StoryAppProps) {
  const [got, setGot] = useState<StoryFile[] | Pause | null>(null), [turn, setTurn] = useState(0)
  useEffect(() => {
    let current = true
    void Promise.all([load(names), pauses()]).then(([stories, list]) => { if (current) setGot(list.find((p) => p.date === todayInIndia(new Date())) ?? stories) })
    return () => { current = false }
  }, [names, load, pauses, turn])
  const playable = Array.isArray(got) && got.length > 0
  useEffect(() => (playable ? sound.attach() : undefined), [sound, playable]) // a paused day has no sound at all
  if (!got) return <p className="full-page" role="status">One moment…</p>
  if (!Array.isArray(got)) return <Paused pause={got} />
  if (!got.length) return <main className="full-page" role="alert"><p>Today’s stories didn’t load.</p><button type="button" className="btn" onClick={() => { setGot(null); setTurn(turn + 1) }}>Try again</button></main>
  return <StoryDay stories={got} sound={sound} saved={loadPicks()} save={savePicks} />
}
