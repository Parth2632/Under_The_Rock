import { useEffect, useRef, useState } from 'react'
import type { Accepted } from '../day/types'
import type { Game } from '../game/game'
import { Timer } from './Timer'
import { Pins } from './Pins'
import { Proof } from './Proof'
import type { Ask, Said } from './useRound'

interface AnswerBarProps {
  game: Game
  /** The answers to this question, to colour the ones already found. */
  accepted: Accepted[]
  ask: Ask | null
  /** About the last try, while the question is still open. */
  said: Said | null
  busy: boolean
  /** The words being looked up, or empty. */
  looking: string
  /** The day hasn't begun: the rules are on the sign. */
  waiting: boolean
  allSolved: boolean
  /** The topic after this one. It gives a reason to look, before the news itself does. */
  nextRoom?: string
  onBegin: () => void
  /** The player tapped the box or typed. Selecting the box for them doesn't count. */
  onStart: () => void
  onSubmit: (raw: string, asTyped?: boolean) => void
  onSkip: () => void
  onNext: () => void
}

export function AnswerBar({ game, accepted, ask, said, busy, looking, waiting, allSolved, nextRoom, onBegin, onStart, onSubmit, onSkip, onNext }: AnswerBarProps) {
  const [text, setText] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const told = game.phase === 'told'

  useEffect(() => setText(''), [game.index, game.phase, said]) // every try starts with an empty box
  // Keep the keyboard user's place. Phones don't get focus, because it would open the keyboard.
  useEffect(() => {
    if (busy) return
    if (told || waiting) nextButton.current?.focus()
    else if (window.matchMedia?.('(pointer: fine)').matches) box.current?.focus()
  }, [told, waiting, busy, game.index])

  if (told || waiting) {
    const last = game.index === 6
    return (
      <div className="bar">
        {told && nextRoom && <p className="next-room">Next room: {nextRoom}</p>}
        <button ref={nextButton} type="button" className="main wide" disabled={busy} onClick={waiting ? onBegin : onNext}>
          {waiting ? 'Start' : !last ? 'Next question' : allSolved ? 'Bring it down' : 'See my day'}
        </button>
      </div>
    )
  }

  const send = () => {
    if (text.trim() && !looking) onSubmit(text)
    box.current?.focus() // the keyboard stays open for the next try
  }
  return (
    <form className="bar" onSubmit={(e) => { e.preventDefault(); send() }}>
      {!busy && <Pins accepted={accepted} found={game.found ?? []} />}
      {ask && (
        <div className="ask" role="alert">
          {ask.suggestions.length === 1 ? (
            <>
              <span>Did you mean {ask.suggestions[0]}?</span>
              <button type="button" onClick={() => onSubmit(ask.suggestions[0], true)}>Yes</button>
            </>
          ) : (
            <>
              <span>Did you mean…</span>
              {ask.suggestions.map((s) => <button type="button" key={s} onClick={() => onSubmit(s, true)}>{s}</button>)}
            </>
          )}
          <button type="button" onClick={() => onSubmit(ask.typed, true)}>No</button>
        </div>
      )}
      {looking && <div className="said" role="status"><p><b>“{looking}”</b> Hmm, let me check. The clock is waiting.</p></div>}
      {said && !ask && !looking && (
        <div key={said.id} className={`said ${said.right ? 'kept' : ''}`} role="status">
          <p><b>{said.head}</b> {said.text}</p>
          {said.sources && <Proof sources={said.sources} />}
        </div>
      )}
      <div className="row small">
        <Timer ends={game.ends} stopped={busy || looking !== ''} />
        <button type="button" className={game.best ? 'take' : 'quiet'} disabled={busy || looking !== ''} onClick={onSkip}>{game.best ? `Take ${game.best.points}` : 'Skip'}</button>
      </div>
      <div className="row">
        <input
          id="answer" ref={box} value={text} onPointerDown={onStart} onChange={(e) => { if (looking) return; onStart(); setText(e.target.value) }} readOnly={busy}
          placeholder={game.best ? 'Dig for a rarer one' : game.ends === undefined ? 'Type to start the clock' : 'Type anything that fits'} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          maxLength={60} enterKeyHint="go"
        />
        {/* A tap must not take the focus, or the phone keyboard closes between tries. */}
        <button type="submit" className="main" disabled={busy || looking !== ''} onMouseDown={(e) => e.preventDefault()}>Crack it</button>
      </div>
    </form>
  )
}
