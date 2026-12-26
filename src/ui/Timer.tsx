import { useEffect, useState } from 'react'
import { SECONDS } from '../game/game'

/**
 * A strip of paper that burns down, and the seconds left.
 * The browser slides the strip by itself, and only this small part redraws when the number changes.
 */
export function Timer({ ends, stopped }: { /** Missing until the player taps the box or types. */ ends?: number; stopped: boolean }) {
  const read = () => (ends === undefined ? SECONDS : Math.min(SECONDS, Math.max(0, Math.ceil((ends - Date.now()) / 1000))))
  const [left, setLeft] = useState(read)
  // Worked out once for each question, or the strip would jump on every redraw.
  const [strip, setStrip] = useState<{ ends?: number; delay: number }>({ delay: 0 })
  if (ends !== strip.ends) { setStrip({ ends, delay: ends === undefined ? 0 : (ends - Date.now()) / 1000 - SECONDS }); setLeft(read()) }
  useEffect(() => {
    if (ends === undefined || stopped) return
    const look = setInterval(() => setLeft(read()), 200)
    return () => clearInterval(look)
  }, [ends, stopped]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="timer" role="timer" aria-label={ends === undefined ? `${SECONDS} seconds, starting when you type` : `${left} seconds left`} data-low={left <= 5 || undefined}>
      <b>{left}</b>
      <span className="track"><i key={ends} style={ends === undefined ? { animation: 'none' } : { animationDuration: `${SECONDS}s`, animationDelay: `${strip.delay}s`, animationPlayState: stopped ? 'paused' : 'running' }} /></span>
    </div>
  )
}
