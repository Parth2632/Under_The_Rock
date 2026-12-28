import { useEffect, useRef, useState } from 'react'

const LASTS = 600

/** The score in the header. New points are counted up, so they feel earned. */
export function Tally({ points }: { points: number }) {
  const [shown, setShown] = useState(points)
  const from = useRef(points)
  useEffect(() => {
    const start = from.current
    from.current = points
    if (points <= start || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) { setShown(points); return }
    const began = performance.now()
    let frame = 0
    const step = (now: number) => {
      const u = Math.min(1, Math.max(0, (now - began) / LASTS))
      setShown(Math.round(start + (points - start) * (1 - (1 - u) ** 3)))
      if (u < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [points])
  return <span className="tally">{shown} points</span>
}
