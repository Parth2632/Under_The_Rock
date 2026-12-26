import { useEffect, useRef, useState } from 'react'
import { SKIP_SECONDS, type Game } from '../game/game'
import type { Ask } from './useRound'

interface AnswerBarProps {
  game: Game
  ask: Ask | null
  busy: boolean
  allSolved: boolean
  onSubmit: (raw: string, asTyped?: boolean) => void
  onHint: () => void
  onSkip: () => void
  onNext: () => void
  /** The first letter starts the timer. */
  onType: () => void
}

const NEXT_HINT_POINTS = [70, 40]

export function AnswerBar({ game, ask, busy, allSolved, onSubmit, onHint, onSkip, onNext, onType }: AnswerBarProps) {
  const [text, setText] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const told = game.phase === 'told'

  // Only an answer or a new question empties the box. A hint keeps what was typed.
  useEffect(() => setText(''), [game.index, game.phase, game.tried])
  // Keep the keyboard user's place. Phones don't get focus, because it would open the keyboard.
  useEffect(() => {
    if (busy) return
    if (told) nextButton.current?.focus()
    else if (window.matchMedia?.('(pointer: fine)').matches) box.current?.focus()
  }, [told, busy, game.index])

  if (told) {
    const last = game.index === 6
    return (
      <div className="bar">
        <button ref={nextButton} type="button" className="main wide" disabled={busy} onClick={onNext}>
          {!last ? 'Next question' : allSolved ? 'Bring it down' : 'See my day'}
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
      <div className="row">
        <input
          id="answer" ref={box} value={text} onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) onType() }} readOnly={busy}
          placeholder="Type your answer" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          maxLength={60} enterKeyHint="go"
        />
        <button type="submit" className="main" disabled={busy}>Crack it</button>
      </div>
      <div className="row small">
        {game.paidHints < 2 && (
          <button type="button" disabled={busy} onClick={onHint}>Hint ({NEXT_HINT_POINTS[game.paidHints]} points)</button>
        )}
        <button type="button" className="quiet" disabled={busy} onClick={onSkip}>Skip (+{SKIP_SECONDS} s)</button>
      </div>
    </form>
  )
}
