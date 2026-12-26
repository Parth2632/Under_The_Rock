import { useCallback, useEffect, useRef, useState } from 'react'
import type { CaveMotion } from '../cave/CaveEngine'
import type { Day, Source } from '../day/types'
import type { Account } from '../game/account'
import type { Crowd } from '../game/crowdLink'
import { newGame, play, pointsOf, QUESTIONS, TRIES, type Action, type Game } from '../game/game'
import { scoreByTopic } from '../game/history'
import type { Store } from '../game/storage'
import type { Sound } from '../sound/sound'
import { TOPIC_LOOKS } from './topics'
import { clean, judge, type Judged } from '../judge/judge'

export interface Message { tone: 'bad' | 'plain'; head: string; text: string; sources?: Source[] }
export interface Ask { typed: string; suggestions: string[] }

const solvedList = (g: Game) => Array.from({ length: QUESTIONS }, (_, i) => g.results[i]?.solved ?? false)

function messageFor(judged: Judged, after: Game): Message | null {
  const readAs = 'readAs' in judged && judged.readAs ? `We read that as “${judged.readAs}”.` : ''
  if (judged.kind === 'unlisted') return { tone: 'plain', head: 'Not on our list yet.', text: 'That one was free, so try another.' }
  if (judged.kind === 'wrong') {
    const left = TRIES - after.wrongs
    const tries = left === 0 ? 'No tries left.' : `${left} ${left === 1 ? 'try' : 'tries'} left.`
    return { tone: 'bad', head: 'Not that one.', text: [readAs, judged.answer.why, tries].filter(Boolean).join(' '), sources: judged.answer.sources }
  }
  return readAs ? { tone: 'plain', head: readAs, text: '' } : null
}

/** Plays one day: connects the rules, the cave and saved progress. */
export function useRound(day: Day, today: string, store: Store, sound: Sound, crowd: Crowd | null, account: Account | null) {
  // The day file's own date is part of the key, so backup progress never lands on real questions.
  const key = `${today}|${day.date}`
  const record = (g: Game) => store.record(day.date, scoreByTopic(day.questions.map((q) => q.topic), g))
  const [game, setGame] = useState<Game>(() => {
    const saved = store.load(key) ?? newGame()
    if (saved.phase === 'out') record(saved) // days finished before scores were kept
    return saved
  })
  const [message, setMessage] = useState<Message | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [busy, setBusy] = useState(false)
  const [launching, setLaunching] = useState(false)
  const lock = useRef(false) // state updates too late to stop a double tap
  const engine = useRef<CaveMotion | null>(null)

  const save = (next: Game) => {
    store.save(key, next)
    if (next.phase === 'out') { store.finish(today); record(next); void crowd?.finish(day.date, pointsOf(next)); void account?.sync() } // sent now, so the count is often back before the end page
  }
  useEffect(() => { if (game.phase !== 'out') crowd?.wake(day.date) }, [crowd, day.date]) // once, at the start
  useEffect(() => { void account?.sync() }, [account]) // sends what's waiting, and brings days from other devices

  const onReady = useCallback((e: CaveMotion) => {
    engine.current = e
    e.onSound = sound.play
    const g = store.load(key) ?? newGame()
    const solved = solvedList(g)
    sound.progress(solved.filter(Boolean).length)
    sound.quiet(g.phase !== 'asking')
    e.setPaintings(day.questions.map((q) => ({ picture: q.picture, light: TOPIC_LOOKS[q.topic].light })), g.phase === 'out' ? -1 : g.index)
    if (g.phase === 'out') e.hideSign()
    e.setSolved(solved, g.phase === 'out' && solved.every(Boolean))
  }, [store, key, day, sound])

  /** Runs one animation at a time and ignores taps until it ends. */
  const during = async (work: () => Promise<void>) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try { await work() } finally { lock.current = false; setBusy(false) }
  }

  const submit = (raw: string, asTyped = false) => {
    if (lock.current || game.phase !== 'asking') return
    const question = day.questions[game.index]
    const judged = judge(raw, question, { asTyped })
    if (judged.kind === 'empty') return
    if (judged.kind === 'ask') { setMessage(null); setAsk({ typed: raw, suggestions: judged.suggestions }); return }
    setAsk(null)

    const next = play(game, { type: 'answer', judged, text: clean(raw) })
    if (next === game) { setMessage({ tone: 'plain', head: game.tried.includes(clean(raw)) ? 'You already tried that.' : 'Same answer, new words.', text: 'It cost nothing.' }); return }
    save(next) // before the animation, so closing the page can't lose it
    setMessage(null)
    sound.progress(solvedList(next).filter(Boolean).length) // before the crack, which plays the tune so far
    void during(async () => {
      const points = next.results[game.index]?.points ?? 0
      await engine.current?.throwAnswer({ word: raw.trim(), kind: judged.kind, crack: game.index, style: question.style, points })
      setGame(next)
      sound.quiet(next.phase !== 'asking')
      setMessage(messageFor(judged, next))
    })
  }

  const act = (type: Exclude<Action['type'], 'answer'>) => {
    if (lock.current) return
    const next = play(game, { type })
    if (next === game) return
    save(next)
    setAsk(null)
    if (type === 'hint') { sound.play('hint'); setGame(next); return }
    void during(async () => {
      if (next.phase !== 'out') {
        await engine.current?.swapSign(() => {
          setGame(next)
          sound.quiet(next.phase !== 'asking')
          setMessage(null)
          if (next.index !== game.index) engine.current?.lookAt(next.index)
        })
        return
      }
      engine.current?.lookAt(-1)
      if (solvedList(next).every(Boolean)) {
        setLaunching(true)
        await engine.current?.launch()
        setLaunching(false)
      } else { engine.current?.hideSign(); sound.play('home') }
      setGame(next)
    })
  }

  return {
    game, message, ask, busy, launching, onReady, submit,
    hint: () => act('hint'),
    skip: () => act('skip'),
    next: () => act('next'),
    dismissAsk: () => setAsk(null),
    skipLaunch: () => engine.current?.skipLaunch(),
    solved: solvedList(game),
  }
}
