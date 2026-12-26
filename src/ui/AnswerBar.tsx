import { useEffect, useRef, useState } from 'react'
import type { Game } from '../game/game'
import { Timer } from './Timer'
import type { Ask } from './useRound'

interface AnswerBarProps {
  game: Game
  ask: Ask | null
  busy: boolean
  /** The day hasn't begun: the rules are on the sign. */
  waiting: boolean
  allSolved: boolean
  onBegin: () => void
  /** The player tapped the box or typed. Selecting the box for them doesn't count. */
  onStart: () => void
  onSubmit: (raw: string, asTyped?: boolean) => void
  onSkip: () => void
  onNext: () => void
}

export function AnswerBar({ game, ask, busy, waiting, allSolved, onBegin, onStart, onSubmit, onSkip, onNext }: AnswerBarProps) {
  const [text, setText] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const told = game.phase === 'told'

  useEffect(() => setText(''), [game.index, game.phase])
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
        <button ref={nextButton} type="button" className="main wide" disabled={busy} onClick={waiting ? onBegin : onNext}>
          {waiting ? 'Start' : !last ? 'Next question' : allSolved ? 'Bring it down' : 'See my day'}
        </button>
      </div>
    )
  }

  const send = () => {
    if (!text.trim()) { box.current?.focus(); return }
    box.current?.blur() // closes the phone keyboard, so the wall is in view
    onSubmit(text)
  }
  return (
    <form className="bar" onSubmit={(e) => { e.preventDefault(); send() }}>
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
      <div className="row small">
        <Timer ends={game.ends} stopped={busy} />
        <button type="button" className="quiet" disabled={busy} onClick={onSkip}>Skip</button>
      </div>
      <div className="row">
        <input
          id="answer" ref={box} value={text} onPointerDown={onStart} onChange={(e) => { onStart(); setText(e.target.value) }} readOnly={busy}
          placeholder="Type one answer" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          maxLength={60} enterKeyHint="go"
        />
        <button type="submit" className="main" disabled={busy}>Crack it</button>
      </div>
    </form>
  )
}
