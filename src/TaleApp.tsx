import { useCallback, useEffect, useMemo, useState } from 'react'
import './story/story.css'
import type { Account } from './game/account'
import type { Store } from './game/storage'
import { makeSound } from './sound/sound'
import { dayFrom, keepShare, loadPicks, loadTale, savePicks, yesterday, type Tale } from './story/tales'
import { loadStories } from './story/trial'
import { greet } from './story/host'
import { storySound, type StorySound } from './story/tune'
import type { StoryFile } from './story/types'
import { loadClips } from './story/voice'
import { inLang } from './story/words'
import { DOOR } from './ui/doorWords'
import { Gate } from './ui/Gate'
import { KeepStreak } from './ui/KeepStreak'
import { LangProvider, useLang } from './ui/lang'
import { StoryDay } from './ui/StoryDay'
import { StreakStrip } from './ui/StreakStrip'

export interface TaleProps { tale: Tale; pauses: string[]; store: Store; account: Account | null; /** Nobody is signed in, and sign-in is on. */ shut: boolean; /** Every story was finished. */ onOut: () => void; /** No story of the day could be opened. */ onFail: () => void; sound?: StorySound; load?: typeof loadStories; tales?: typeof loadTale }
let oneSound: StorySound | undefined
const pageSound = () => (oneSound ??= storySound(makeSound({ level: 0.55 })))

/** A day of picture stories. It loads apart from the ordering game, so neither slows the other down. */
export default function TaleApp({ sound = pageSound(), ...props }: TaleProps) { return <LangProvider sound={sound}><TaleDay {...props} sound={sound} /></LangProvider> }
function TaleDay({ tale, pauses, store, account, shut, onOut, onFail, sound, load = loadStories, tales = loadTale }: TaleProps & { sound: StorySound }) {
  const [got, setGot] = useState<StoryFile[] | null>(null), [open, setOpen] = useState(false), [next, setNext] = useState<StoryFile | null>(null), [share] = useState(() => yesterday(tale.date)), { lang, t } = useLang()
  useEffect(() => {
    let current = true
    void Promise.all([load(tale.old ? [...tale.stories, tale.old] : tale.stories), loadClips()]).then(([all]) => { if (!current) return; if (all.some((s) => s.id !== tale.old)) setGot(all); else onFail() })
    return () => { current = false }
  }, [tale, load, onFail])
  const told = useMemo(() => got?.map((s) => inLang(s, lang)), [got, lang]), ready = !!told
  useEffect(() => (ready ? sound.attach() : undefined), [sound, ready])
  const done = useCallback((right: number) => {
    store.finish(tale.date); keepShare(tale.date, right); onOut(); void account?.sync()
    const date = dayFrom(tale.date, 1)
    if (!pauses.includes(date)) void tales(date).then((t) => (t ? load(t.stories.slice(0, 1)) : [])).then((s) => setNext(s[0] ?? null)) // no list yet: nothing is promised
  }, [store, tale, onOut, account, pauses, tales, load])
  const save = useCallback((picks: Parameters<typeof savePicks>[1]) => savePicks(tale.date, picks), [tale])
  if (!told) return <p className="full-page" role="status">{t.wait}</p>
  const stories = told.filter((s) => s.id !== tale.old)
  const foot = (
    <div className="mine-days">
      {next && <p className="soon">{DOOR[lang].tomorrow(inLang(next, lang).about)}</p>}
      <StreakStrip today={tale.date} days={[...new Set([...store.days(), tale.date])]} pauses={pauses} lang={lang} />
      {account && (open ? <KeepStreak account={account} asks={store.daysPlayed() >= 3} lang={lang} /> : <button type="button" className="account" onClick={() => setOpen(true)}>{DOOR[lang].account}</button>)}
    </div>
  )
  return <StoryDay stories={stories} old={told.find((s) => s.id === tale.old)} sound={sound} saved={loadPicks(tale.date)} save={save} hello={share === null ? undefined : greet(share, lang)} onDone={done} foot={foot} gate={shut && account ? <Gate account={account} more={stories.length - 1} lang={lang} story /> : undefined} />
}
