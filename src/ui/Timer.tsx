import { useSyncExternalStore } from 'react'
import type { Clock } from '../game/clock'
import { clockText, SKIP_SECONDS } from '../game/game'

/** The time so far, and a short "+30 s" that jumps out of it after a skip. */
export function Timer({ clock }: { clock: Clock }) {
  const { seconds, skips } = useSyncExternalStore(clock.subscribe, clock.read)
  if (seconds === undefined) return null
  return (
    <span className="timer">
      <span role="timer" aria-label="Your time">{clockText(seconds)}</span>
      {skips > 0 && <b className="added" key={skips}>+{SKIP_SECONDS} s</b>}
    </span>
  )
}
