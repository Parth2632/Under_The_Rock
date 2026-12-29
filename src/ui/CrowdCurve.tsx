import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { crowdLines, curveOf, POINT, type Mine } from '../game/crowd'
import type { Crowd } from '../game/crowdLink'
import { mostFor } from '../game/rules'

const STEPS = 12 // rows of blocks, so the hill is cut from the same big pixels as the ground

/** Everyone's depth today as a hill of blocks. Mine is marked, and the blocks I dug past are lit. */
export function CrowdCurve({ crowd, date, mine }: { crowd: Crowd; date: string; mine: Mine }) {
  const [counts, setCounts] = useState(() => crowd.last(date)), [away, setAway] = useState(false)
  // The hill rises once a day, when it's first seen. After that it's simply there.
  const [rise, setRise] = useState<'waiting' | 'rising' | ''>(() => (crowd.climbed(date) || typeof IntersectionObserver === 'undefined' ? '' : 'waiting'))
  const plot = useRef<HTMLDivElement>(null)
  const depth = mine.reduce((sum, m) => sum + m.points, 0), most = mostFor(mine.length), at = (depth / most) * 100, here = depth / POINT

  useEffect(() => {
    let current = true
    void crowd.finish(date, mine.map((m) => m.points)).then((found) => {
      if (!current) return
      if (found) setCounts(found); else { setAway(true); setRise('') }
    })
    return () => { current = false }
  }, [crowd, date]) // the points of a finished day never change

  const ready = counts !== null
  useEffect(() => {
    if (rise !== 'waiting' || !ready || !plot.current) return
    const eye = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return
      eye.disconnect()
      crowd.climb(date)
      setRise('rising')
    }, { threshold: .8 })
    eye.observe(plot.current)
    return () => eye.disconnect()
  }, [rise, ready, crowd, date])

  const curve = counts && curveOf(counts, mine.length)
  // With few players there's no curve. Each player is a block, and the same depth piles up.
  const few = counts && !curve ? Object.entries(counts.totals).flatMap(([total, n]) => Array.from({ length: +total === depth ? n - 1 : n }, (_, i) => ({ total: +total, i }))) : []
  const pile = Math.min(8, 88 / Math.max(1, ...few.map((d) => d.i + 1))) // px for each block
  const lines = counts ? crowdLines(counts, mine) : [away ? "The crowd can't be counted right now. We'll try again next time." : "Counting today's crowd…"]
  return (
    <section className={`crowd ${rise}`} aria-label="Today's crowd">
      <div role="status">{lines.map((line, i) => (i ? <p key={i}>{line}</p> : <h3 key={i}>{line}</h3>))}</div>
      <div className="plot" ref={plot} aria-hidden="true">
        {curve?.map((h, i) => <i key={i} className={i <= here ? 'lit' : ''} style={{ height: `${Math.max(1, Math.round(h * STEPS)) / STEPS * 100}%`, '--i': i } as CSSProperties} />)}
        {few.map(({ total, i }) => <b key={`${total} ${i}`} style={{ left: `${Math.min(1, total / most) * 100}%`, bottom: i * pile }} />)}
        <span className="me" style={{ left: `${at}%` }} />
      </div>
      <p className="ends" aria-hidden="true">{at > 14 && <span>0 m</span>}<strong style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}>You, {depth} m</strong>{at < 82 && <span className="deepest">{most} m</span>}</p>
      <p className="small-print">{curve ? 'Taller means more players stopped there.' : few.length ? 'Each block is a player. The hill starts at 20 others.' : ''}</p>
    </section>
  )
}
