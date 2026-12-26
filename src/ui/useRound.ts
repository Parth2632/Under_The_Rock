import { useCallback, useEffect, useRef, useState } from 'react'
import type { CaveMotion } from '../cave/CaveEngine'
import type { Day, Source } from '../day/types'
import type { Account } from '../game/account'
import type { Crowd } from '../game/crowdLink'
import { newGame, play, pointsOf, QUESTIONS, SECONDS, secondsLeft, type Game } from '../game/game'
import { scoreByTopic } from '../game/history'
import type { Store } from '../game/storage'
import type { Sound } from '../sound/sound'
import { TOPIC_LOOKS } from './topics'
import { judge, type Judged } from '../judge/judge'

export interface Message { head: string; text: string; sources?: Source[] }
export interface Ask { typed: string; suggestions: string[] }

/** The sign needs this long to drop into place, so it isn't taken from the player's 30 seconds. */
const LANDING_MS = 300

const solvedList = (g: Game) => Array.from({ length: QUESTIONS }, (_, i) => g.results[i]?.solved ?? false)
/** How far into the day a game is. */
const progress = (g: Game) => (g.phase === 'out' ? QUESTIONS * 2 : g.index * 2 + (g.phase === 'told' ? 1 : 0))

function messageFor(judged: Judged): Message | null {
  const readAs = 'readAs' in judged && judged.readAs ? `We read that as “${judged.readAs}”.` : ''
  if (judged.kind === 'unlisted') return { head: 'Not on our list.', text: 'Every answer here needs a source we can show.' }
  if (judged.kind === 'wrong') return { head: 'Not that one.', text: [readAs, judged.answer.why].filter(Boolean).join(' '), sources: judged.answer.sources }
  return readAs ? { head: readAs, text: '' } : null
}

/** Plays one day: connects the rules, the cave and saved progress. */
export function useRound(day: Day, today: string, store: Store, sound: Sound, crowd: Crowd | null, account: Account | null, onOut: () => void) {
  // The day file's own date is part of the key, so backup progress never lands on real questions.
  const key = `${today}|${day.date}`
  const record = (g: Game) => store.record(day.date, scoreByTopic(day.questions.map((q) => q.topic), g))
  const [game, setGame] = useState<Game>(() => {
    const saved = store.load(key) ?? newGame()
    if (saved.phase === 'out') record(saved) // days finished before scores were kept
    return saved
  })
  const [begun, setBegun] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [busy, setBusy] = useState(false)
  const [launching, setLaunching] = useState(false)
  const lock = useRef(false) // state updates too late to stop a double tap
  const engine = useRef<CaveMotion | null>(null)
  const waiting = game.phase === 'asking' && game.index === 0 && game.ends === undefined && !begun

  const save = (next: Game) => {
    store.save(key, next)
    if (next.phase === 'out') { onOut(); store.finish(today); record(next); void crowd?.finish(day.date, pointsOf(next)); void account?.sync() } // sent now, so the count is often back before the end page
  }
  useEffect(() => { if (game.phase !== 'out') crowd?.wake(day.date) }, [crowd, day.date]) // once, at the start
  useEffect(() => { if (game.phase === 'out') onOut() }, [game.phase, onOut])
  useEffect(() => { void account?.sync() }, [account]) // sends what's waiting, and brings days from other devices

  /** Puts a saved game on the wall. */
  const show = useCallback((e: CaveMotion, g: Game) => {
    const solved = solvedList(g)
    sound.progress(solved.filter(Boolean).length)
    if (g.phase === 'out') e.hideSign()
    e.setSolved(solved, g.phase === 'out' && solved.every(Boolean))
  }, [sound])
  const onReady = useCallback((e: CaveMotion) => {
    engine.current = e
    e.onSound = sound.play
    const g = store.load(key) ?? newGame()
    e.setPaintings(day.questions.map((q) => ({ picture: q.picture, light: TOPIC_LOOKS[q.topic].light })), g.phase === 'out' ? -1 : g.index)
    show(e, g)
  }, [store, key, day, sound, show])

  /** Another window may have played on. Then this one follows it, and nothing is answered twice. */
  const isBehind = (): boolean => {
    const saved = store.load(key)
    if (!saved || progress(saved) <= progress(game)) return false
    setAsk(null); setMessage(null); setGame(saved)
    if (engine.current) { engine.current.lookAt(saved.phase === 'out' ? -1 : saved.index); show(engine.current, saved) }
    return true
  }

  /** Runs one animation at a time and ignores taps until it ends. */
  const during = async (work: () => Promise<void>) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try { await work() } finally { lock.current = false; setBusy(false) }
  }

  /** The question is on the sign, so its 30 seconds begin. A window opened twice shares one clock. */
  const startClock = (g: Game) => {
    const saved = store.load(key), from = saved && progress(saved) === progress(g) ? saved : g
    const next = play(from, { type: 'start', now: Date.now() + LANDING_MS })
    if (next !== from) save(next)
    setGame(next)
  }

  /** Shows how a question ended, without a throw. */
  const end = (next: Game) => {
    save(next)
    sound.play('skip')
    setAsk(null)
    void during(async () => { await engine.current?.swapSign(() => { setGame(next); setMessage(null) }) })
  }
  const expire = () => {
    if (lock.current || game.ends === undefined || isBehind()) return
    const next = play(game, { type: 'timeout', now: game.ends })
    if (next !== game) end(next)
  }

  useEffect(() => {
    if (game.phase !== 'asking' || lock.current) return
    if (game.ends === undefined) { if (game.index > 0) startClock(game); return } // the page closed while this question was coming in
    // Never longer than one turn, even if the device's clock was moved.
    const timer = setTimeout(expire, Math.min(game.ends - Date.now(), SECONDS * 1000 + LANDING_MS))
    return () => clearTimeout(timer)
  }, [game, busy]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (raw: string, asTyped = false) => {
    if (lock.current || game.phase !== 'asking' || isBehind()) return
    if (secondsLeft(game, Date.now()) === 0) { expire(); return } // a sleeping laptop can wake up late
    const question = day.questions[game.index]
    const judged = judge(raw, question, { asTyped })
    if (judged.kind === 'empty') return
    if (judged.kind === 'ask') { setAsk({ typed: raw, suggestions: judged.suggestions }); return }
    setAsk(null)

    const next = play(game, { type: 'answer', judged })
    if (next === game) return
    save(next) // before the animation, so closing the page can't lose it
    sound.progress(solvedList(next).filter(Boolean).length) // before the crack, whose coin rings higher each time
    void during(async () => {
      const points = next.results[game.index]?.points ?? 0
      await engine.current?.throwAnswer({ word: raw.trim(), kind: judged.kind, crack: game.index, style: question.style, points })
      setGame(next)
      setMessage(messageFor(judged))
    })
  }

  const begin = () => {
    if (isBehind()) return
    void during(async () => {
      await engine.current?.swapSign(() => setBegun(true))
      startClock(game)
    })
  }
  const skip = () => {
    if (lock.current || isBehind()) return
    const next = play(game, { type: 'skip' })
    if (next !== game) end(next)
  }
  const next = () => {
    if (lock.current || isBehind()) return
    const after = play(game, { type: 'next' })
    if (after === game) return
    save(after)
    void during(async () => {
      if (after.phase !== 'out') {
        await engine.current?.swapSign(() => { setGame(after); setMessage(null); engine.current?.lookAt(after.index) })
        startClock(after)
        return
      }
      engine.current?.lookAt(-1)
      if (solvedList(after).every(Boolean)) {
        setLaunching(true)
        await engine.current?.launch()
        setLaunching(false)
      } else { engine.current?.hideSign(); sound.play('home') }
      setGame(after)
    })
  }

  return { game, message, ask, busy, launching, waiting, onReady, begin, submit, skip, next, skipLaunch: () => engine.current?.skipLaunch(), solved: solvedList(game) }
}
