import { useEffect, useMemo, useState } from 'react'
import { todayInIndia } from './day/loadDay'
import { loadPauses, type Pause } from './day/pauses'
import { loadPicks, loadStories, savePicks } from './story/trial'
import type { StorySound } from './story/tune'
import type { StoryFile } from './story/types'
import { loadClips } from './story/voice'
import { inLang } from './story/words'
import { LangProvider, useLang } from './ui/lang'
import { Paused } from './ui/Paused'
import { StoryDay } from './ui/StoryDay'

export interface StoryAppProps { names: string[]; /** Yesterday's story. */ old?: string; sound: StorySound; load?: typeof loadStories; pauses?: typeof loadPauses }
/** The new game on trial. A paused day shows only its message, as in the live game. */
export default function StoryApp(props: StoryAppProps) { return <LangProvider sound={props.sound}><Trial {...props} /></LangProvider> }
function Trial({ names, old, sound, load = loadStories, pauses = loadPauses }: StoryAppProps) {
  const [got, setGot] = useState<StoryFile[] | Pause | null>(null), [turn, setTurn] = useState(0), { lang, t } = useLang()
  useEffect(() => {
    let current = true
    void Promise.all([load(old ? [...names, old] : names), pauses(), loadClips()]).then(([stories, list]) => { if (current) setGot(list.find((p) => p.date === todayInIndia(new Date())) ?? stories) })
    return () => { current = false }
  }, [names, old, load, pauses, turn])
  const told = useMemo(() => (Array.isArray(got) ? got.map((s) => inLang(s, lang)) : []), [got, lang])
  const today = told.filter((s) => s.id !== old), playable = today.length > 0
  useEffect(() => (playable ? sound.attach() : undefined), [sound, playable]) // a paused day has no sound at all
  if (!got) return <p className="full-page" role="status">{t.wait}</p>
  if (!Array.isArray(got)) return <Paused pause={got} />
  if (!playable) return <main className="full-page" role="alert"><p>{t.failed}</p><button type="button" className="btn" onClick={() => { setGot(null); setTurn(turn + 1) }}>{t.retry}</button></main>
  return <StoryDay stories={today} old={told.find((s) => s.id === old)} sound={sound} saved={loadPicks()} save={savePicks} />
}
