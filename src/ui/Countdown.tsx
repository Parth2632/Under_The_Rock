import { useEffect, useState } from 'react'
import type { Look } from '../story/words'
import { DOOR } from './doorWords'

const DAY = 86_400_000, INDIA = 5.5 * 3_600_000
/** Whole minutes until the next midnight in India, when the next stories open. */
export const minutesLeft = (now: number): number => Math.ceil((DAY - ((now + INDIA) % DAY)) / 60_000)
export function Countdown({ look }: { look: Look }) {
  const [left, setLeft] = useState(() => minutesLeft(Date.now()))
  useEffect(() => { const tick = setInterval(() => setLeft(minutesLeft(Date.now())), 20_000); return () => clearInterval(tick) }, [])
  return <p className="until">{DOOR[look].soon(Math.floor(left / 60), left % 60)}</p>
}
