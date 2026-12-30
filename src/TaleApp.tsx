import { useCallback, useEffect, useMemo, useState } from 'react'
import './story/story.css'
import type { Account } from './game/account'
import type { Store } from './game/storage'
import { makeSound } from './sound/sound'
import { dayFrom, keepShare, lastWeek, loadPicks, loadTale, savePicks, yesterday, type Tale } from './story/tales'
import { chosenLine, firstPicks, keptPicks, sendPicks, type Chosen } from './story/chose'
import { dareWords, readBeat } from './story/dare'
import { loadStories } from './story/load'
import { greet } from './story/host'
import { storySound, type StorySound } from './story/tune'
import type { StoryFile } from './story/types'
import { loadClips } from './story/voice'
import { inLang } from './story/words'
import { Countdown } from './ui/Countdown'
import { DayGraph } from './ui/DayGraph'
import { DOOR } from './ui/doorWords'
import { Gate } from './ui/Gate'
import { KeepStreak } from './ui/KeepStreak'
import { LangProvider, useLang } from './ui/lang'
import { markHow, sawHow } from './ui/How'
import { Played, StoryDay } from './ui/StoryDay'
import { StreakStrip, weekday } from './ui/StreakStrip'

export interface TaleProps { tale: Tale; pauses: string[]; store: Store; account: Account | null; /** Nobody is signed in, and sign-in is on. */ shut: boolean; /** Every story was finished. */ onOut: () => void; /** No story of the day could be opened. */ onFail: () => void; sound?: StorySound; load?: typeof loadStories; /** Sends today's picks and brings back everybody's. Null where there is no server. */ send?: typeof sendPicks | null; tales?: typeof loadTale }
let oneSound: StorySound | undefined
const pageSound = () => (oneSound ??= storySound(makeSound({ level: 0.55 })))

/** A day of picture stories. */
export default function TaleApp({ sound = pageSound(), ...props }: TaleProps) { return <LangProvider sound={sound}><TaleDay {...props} sound={sound} /></LangProvider> }
function TaleDay({ tale, pauses, store, account, shut, onOut, onFail, sound, load = loadStories, tales = loadTale, send = null }: TaleProps & { sound: StorySound }) {
  const [fresh] = useState(() => !sawHow()), [got, setGot] = useState<StoryFile[] | null>(null), [open, setOpen] = useState(false), [next, setNext] = useState<StoryFile | null>(null), [share] = useState(() => yesterday(tale.date)), [end, setEnd] = useState<{ mine: number[][]; right: number; week: (number | null)[]; /** Undefined while we wait for the server. */ all: Chosen | null | undefined } | null>(null), { lang, look, w, show } = useLang()
  useEffect(() => {
    let current = true
    void Promise.all([load(tale.old ? [...tale.stories, tale.old] : tale.stories), loadClips()]).then(([all]) => { if (!current) return; if (all.some((s) => s.id !== tale.old)) setGot(all); else onFail() })
    return () => { current = false }
  }, [tale, load, onFail])
  const told = useMemo(() => got?.map((s) => inLang(s, lang)), [got, lang]), ready = !!told
  useEffect(() => (ready ? sound.attach() : undefined), [sound, ready])
  const real = useMemo(() => got?.filter((s) => s.id !== tale.old).map((s) => s.moments.map((m) => m.real)) ?? [], [got, tale])
  const done = useCallback((share: number, picks: number[][]) => {
    const mine = firstPicks(tale.date, picks), right = real.reduce((n, story, i) => n + story.filter((r, k) => mine[i]?.[k] === r).length, 0)
    store.finish(tale.date); keepShare(tale.date, share); onOut(); void account?.sync()
    setEnd({ mine, right, week: lastWeek(tale.date), all: send ? undefined : null })
    if (send) void send(tale.date, mine, right).then((all) => setEnd((e) => e && { ...e, all }))
    const date = dayFrom(tale.date, 1)
    if (!pauses.includes(date)) void tales(date).then((t) => (t && !t.again ? load(t.stories.slice(0, 1)) : [])).then((s) => setNext(s[0] ?? null)) // no list yet: nothing is promised
  }, [store, tale, onOut, account, pauses, tales, load, send, real])
  const save = useCallback((picks: Parameters<typeof savePicks>[1]) => savePicks(tale.date, picks), [tale])
  if (!told) return <p className="full-page" role="status">{w.wait}</p>
  const stories = told.filter((s) => s.id !== tale.old)
  const of = stories.reduce((n, s) => n + s.moments.length, 0), beat = readBeat(location.search, tale.date, of)
  const foot = (
    <div className="mine-days">
      {next && <p className="soon">{show(DOOR[lang].tomorrow(inLang(next, lang).about))}</p>}
      {!pauses.includes(dayFrom(tale.date, 1)) && <Countdown look={look} />}
      <StreakStrip today={tale.date} days={[...new Set([...store.days(), tale.date])]} pauses={pauses} lang={look} />
      {account && (open ? <KeepStreak account={account} asks={store.daysPlayed() >= 3} lang={look} /> : <button type="button" className="account" onClick={() => setOpen(true)}>{DOOR[look].account}</button>)}
    </div>
  )
  // One play a day. A finished day shows its first result, also when the page is opened again.
  const over = store.days().includes(tale.date), kept = over ? keptPicks(tale.date) : null, picked = { ...loadPicks(tale.date), ...(kept && Object.fromEntries(stories.map((s, i) => [s.id, kept[i] ?? []]))) }
  if (over && !end && !stories.every((s) => picked[s.id]?.length === s.moments.length)) return <Played sound={sound} foot={foot} />
  return <StoryDay fresh={fresh} onMet={markHow} stories={stories} old={told.find((s) => s.id === tale.old)} sound={sound} saved={picked} save={save} date={tale.date} beat={beat} crowd={end?.all && show(chosenLine(end.all, stories, end.mine, lang) ?? '')} graph={end && <DayGraph counts={end.all} mine={{ right: end.right, of }} week={end.week.map((share, i) => ({ share, day: weekday(dayFrom(tale.date, i - 6), 'short', look) }))} look={look} />} hello={beat !== null ? dareWords(lang).friend(beat, of) : share === null ? undefined : greet(share, lang)} onDone={done} foot={foot} gate={shut && account ? <Gate account={account} lang={look} /> : undefined} />
}
