import { useCallback, useEffect, useRef, useState } from 'react'
import type { CaveMotion } from '../cave/CaveEngine'
import type { Accepted, Day, Source } from '../day/types'
import type { Account } from '../game/account'
import type { Crowd } from '../game/crowdLink'
import { MOST_WAIT, type Checker, type Verdict } from '../game/checker'
import { newGame, play, POINTS, pointsOf, QUESTIONS, SECONDS, secondsLeft, type Game } from '../game/game'
import { scoreByTopic } from '../game/history'
import type { Store } from '../game/storage'
import type { Sound } from '../sound/sound'
import { TOPIC_LOOKS } from './topics'
import { clean, judge, SAY_MORE, type Judged } from '../judge/judge'

/** What the player hears about their last try, just above the answer box. */
export interface Said { id: number; right: boolean; head: string; text: string; sources?: Source[] }
export interface Ask { typed: string; suggestions: string[] }

const solvedList = (g: Game) => Array.from({ length: QUESTIONS }, (_, i) => g.results[i]?.solved ?? false)
/** How far into the day a game is. */
const progress = (g: Game) => (g.phase === 'out' ? QUESTIONS * 2 : g.index * 2 + (g.phase === 'told' ? 1 : 0))

const readAs = (judged: Judged) => ('readAs' in judged && judged.readAs ? `We read that as “${judged.readAs}”.` : '')

/** One short line, because the clock is running. */
function say(raw: string, judged: Judged, before: Game, after: Game, ours = true): Omit<Said, 'id'> {
  if (judged.kind === 'wrong') return { right: false, head: 'Not that one.', text: [readAs(judged), judged.answer.why].filter(Boolean).join(' '), sources: judged.answer.sources }
  if (judged.kind === 'close') return { right: false, head: `“${raw.trim()}” is close!`, text: judged.hint }
  if (judged.kind !== 'right') return { right: false, head: `“${raw.trim()}”`, text: "isn't on our list. Try another!" }
  const { name, why = '' } = judged.answer
  if (after === before) return { right: false, head: name, text: 'is already yours. Try another!' }
  if (after.best?.answer !== name) return { right: true, head: name, text: `counts too, but ${after.best?.answer} is still your best.` }
  return { right: true, head: `${name}: ${after.best.points} points kept.`, text: ours ? why || 'Dig for a rarer one?' : MISSED }
}

const MISSED = 'We missed that one. Good find!'
/** A new right answer, in the player's own words. */
const newAnswer = (raw: string, { category }: Verdict): Accepted => { const said = raw.trim().replace(/\s+/g, ' '); return { name: said[0].toUpperCase() + said.slice(1), match: [said], category } }

/** Plays one day: connects the rules, the cave and saved progress. */
export function useRound(day: Day, today: string, store: Store, sound: Sound, crowd: Crowd | null, account: Account | null, onOut: () => void, checker: Checker | null = null, dayName = day.date) {
  // The day file's own date is part of the key, so backup progress never lands on real questions.
  const key = `${today}|${day.date}`
  const record = (g: Game) => store.record(day.date, scoreByTopic(day.questions.map((q) => q.topic), g))
  const [game, setGame] = useState<Game>(() => {
    const saved = store.load(key) ?? newGame()
    if (saved.phase === 'out') record(saved) // days finished before scores were kept
    return saved
  })
  const [begun, setBegun] = useState(false)
  const [message, setMessage] = useState('')
  const [said, setSaid] = useState<Said | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [busy, setBusy] = useState(false)
  const [launching, setLaunching] = useState(false)
  /** The words being looked up. The clock stands still meanwhile. */
  const [looking, setLooking] = useState('')
  const tries = useRef(0)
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
    setAsk(null); setSaid(null); setMessage(''); setGame(saved)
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

  /** Changes the sign, also when a tap comes a moment before the cave is ready. */
  const swapSign = async (change: () => void) => { if (engine.current) await engine.current.swapSign(change); else change() }

  /** The saved game, because another window may have found an answer to this same question. */
  const latest = (): Game => { const saved = store.load(key); return saved && progress(saved) === progress(game) ? saved : game }

  /** The player tapped the answer box or typed, so the 30 seconds begin. Reading is free. A window opened twice shares one clock. */
  const startClock = () => {
    if (lock.current || game.phase !== 'asking' || game.ends !== undefined || isBehind()) return
    const from = latest()
    const next = play(from, { type: 'start', now: Date.now() })
    if (next !== from) save(next)
    setGame(next)
  }

  /** Shows how a question ended. The answer that counts flies at the wall once, however many were tried. */
  const end = (next: Game, note = '') => {
    save(next) // before the animation, so closing the page can't lose it
    setAsk(null)
    const { solved, points, answer = '' } = next.results[game.index]
    if (solved) {
      sound.progress(solvedList(next).filter(Boolean).length, { category: next.results[game.index].category ?? 'Common', nth: 1 }) // before the crack, whose coin rings higher each time
      void during(async () => {
        await engine.current?.throwAnswer({ word: answer, crack: game.index, style: day.questions[game.index].style, points })
        setGame(next); setSaid(null); setMessage(note)
      })
      return
    }
    sound.play('skip')
    void during(async () => { await swapSign(() => { setGame(next); setSaid(null); setMessage('') }) })
  }
  const expire = () => {
    if (lock.current || game.ends === undefined || isBehind()) return
    const from = latest(), next = play(from, { type: 'timeout', now: game.ends })
    if (next !== from) end(next)
  }

  useEffect(() => {
    if (game.phase !== 'asking' || game.ends === undefined || lock.current) return
    // Never longer than one turn, even if the device's clock was moved.
    const timer = setTimeout(expire, Math.min(game.ends - Date.now(), SECONDS * 1000))
    return () => clearTimeout(timer)
  }, [game, busy, looking]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (raw: string, asTyped = false) => {
    if (lock.current || game.phase !== 'asking' || isBehind()) return
    if (secondsLeft(game, Date.now()) === 0) { expire(); return } // a sleeping laptop can wake up late
    const question = day.questions[game.index]
    const judged = judge(raw, question, { asTyped })
    if (judged.kind === 'empty') return
    if (judged.kind === 'ask') { setAsk({ typed: raw, suggestions: judged.suggestions }); return }
    setAsk(null)

    const known = latest().extra?.find((x) => clean(x.name) === clean(raw))
    if (known) { settle(raw, { kind: 'right', answer: { ...known, match: [] } }, latest()); return }
    // Only the last step before a no, and only when the word isn't simply too wide.
    if (checker && question.hook && (judged.kind === 'unlisted' || (judged.kind === 'close' && judged.hint === SAY_MORE))) { void lookUp(checker, raw, judged); return }
    settle(raw, judged, latest())
  }

  /** Asks the server about an answer we don't have. Its time is given back, so a slow reply costs the player nothing. */
  const lookUp = async (from: Checker, raw: string, judged: Judged) => {
    lock.current = true
    setLooking(raw.trim())
    setSaid(null)
    const began = Date.now(), question = day.questions[game.index]
    let verdict: Verdict | null = null
    try { verdict = await from.check(dayName, game.index, raw.trim()) } finally { lock.current = false; setLooking('') }
    if (isBehind()) return
    const waited = play(latest(), { type: 'wait', ms: Math.min(Date.now() - began, MOST_WAIT) })
    if (!verdict?.counts) { settle(raw, judged, waited); return }
    const same = question.accepted.find((a) => a.name === verdict.same)
    settle(raw, { kind: 'right', answer: same ?? newAnswer(raw, verdict) }, waited, !same)
  }

  /** What an answer does to the game, once we know what it is. */
  const settle = (raw: string, judged: Judged, from: Game, extra = false) => {
    const next = play(from, { type: 'answer', judged, ...(extra && { extra }) })
    if (next.phase === 'told') { end(next, extra ? MISSED : readAs(judged)); return }
    if (next !== game) { save(next); setGame(next) }
    const line = say(raw, judged, from, next, !extra)
    if (line.right && judged.kind === 'right') sound.progress(solvedList(next).filter(Boolean).length, { category: judged.answer.category ?? 'Common', nth: next.found?.length ?? 1 })
    engine.current?.tryWord({ right: line.right, crack: game.index, points: line.right && judged.kind === 'right' ? POINTS[judged.answer.category ?? 'Common'] : 0 })
    setSaid({ ...line, id: tries.current++ })
  }

  const begin = () => {
    if (isBehind()) return
    void during(async () => { await swapSign(() => setBegun(true)) })
  }
  const skip = () => {
    if (lock.current || isBehind()) return
    const from = latest(), next = play(from, { type: 'skip' })
    if (next !== from) end(next)
  }
  const next = () => {
    if (lock.current || isBehind()) return
    const after = play(game, { type: 'next' })
    if (after === game) return
    save(after)
    void during(async () => {
      if (after.phase !== 'out') {
        const enter = () => { setGame(after); setMessage(''); engine.current?.lookAt(after.index) }
        if (engine.current) await engine.current.walkOn(enter)
        else enter()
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

  return { game, message, said, ask, busy, looking, launching, waiting, onReady, begin, startClock, submit, skip, next, skipLaunch: () => engine.current?.skipLaunch(), solved: solvedList(game) }
}
