import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { crowdLines, curveOf, layersOf, type Points } from '../game/crowd'
import type { Crowd } from '../game/crowdLink'
import { bandOf, BANDS } from '../game/history'

const START = 450, EACH_STEP = 9 // ms. A longer walk takes a little longer.
const CREASES = [0, 6, 15, 21, 31, 37, 47, 54, 62, 70] // where the paper folds, in steps of 10 points
const others = (n: number) => `${n} other ${n === 1 ? 'player' : 'players'}`

/** The hill in folded paper, like the cave. The folds are only shading: the outline is the real curve. */
function Hill({ curve, look, style, box }: { curve: number[]; look: 'dim' | 'lit'; style?: CSSProperties; box?: Ref<SVGSVGElement> }) {
  const id = useId()
  const y = (i: number) => +((1 - curve[i]) * 100).toFixed(2)
  const top = curve.map((_, i) => `${i ? 'L' : 'M'}${i * 10} ${y(i)}`).join('')
  // Every fold starts on the outline. A side that climbs faces the light, and a side that falls is in shade.
  const folds = CREASES.slice(1).map((right, k) => {
    const left = CREASES[k], tall = Math.min(y(left), y(right)), climbs = y(right) < y(left)
    const x = (left + (right - left) * (k % 2 ? .3 : .62)) * 10, low = tall + (100 - tall) * (k % 3 ? .42 : .6)
    const a = left * 10, b = right * 10
    return [
      [climbs ? 0 : 2, `${a},0 ${b},0 ${b},${y(right)} ${x},${low} ${a},${y(left)}`],
      [climbs ? 2 : 1, `${a},${y(left)} ${x},${low} ${a},100`],
      [climbs ? 1 : 3, `${b},${y(right)} ${x},${low} ${b},100`],
      [3, `${a},100 ${x},${low} ${b},100`],
    ] as const
  })
  return (
    <svg className={`hill ${look}`} ref={box} viewBox="0 0 700 100" preserveAspectRatio="none" style={style}>
      <clipPath id={id}><path d={`${top}V100H0Z`} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect className="stone" width="700" height="100" />
        {folds.map((fold, k) => fold.map(([shade, points], i) => <polygon key={`${k} ${i}`} className={`fold f${shade}`} points={points} />))}
      </g>
      <path className="edge" d={top} />
    </svg>
  )
}

/** Today's scores as a hill, from the deepest rock to the sky. The torch is me, and it lights the scores below mine. */
export function CrowdCurve({ crowd, date, mine }: { crowd: Crowd; date: string; mine: Points }) {
  const [counts, setCounts] = useState(() => crowd.last(date))
  const [away, setAway] = useState(false)
  const [walk, setWalk] = useState<'waiting' | 'walking' | ''>(() => (crowd.climbed(date) || typeof IntersectionObserver === 'undefined' ? '' : 'waiting'))
  const plot = useRef<HTMLDivElement>(null), torch = useRef<HTMLDivElement>(null), lit = useRef<SVGSVGElement>(null)
  const scores = mine.map((m) => m.points)
  const score = scores.reduce((a, b) => a + b, 0), here = bandOf(score), at = score / 7 // % along the hill

  useEffect(() => {
    let current = true
    void crowd.finish(date, scores).then((found) => {
      if (!current) return
      if (found) setCounts(found); else { setAway(true); setWalk('') }
    })
    return () => { current = false }
  }, [crowd, date]) // the scores of a finished day never change

  // The walk is the one big moment here, so it waits until the crowd is in and someone can see it.
  const ready = counts !== null
  useEffect(() => {
    if (walk !== 'waiting' || !ready || !plot.current) return
    const eye = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return
      eye.disconnect()
      crowd.climb(date)
      setWalk('walking')
    }, { threshold: .8 })
    eye.observe(plot.current)
    return () => eye.disconnect()
  }, [walk, ready, crowd, date])

  const curve = counts && curveOf(counts)
  const step = Math.round(score / 10)
  // With few players there's no curve. Each player is a dot, and the same score piles up.
  const few = counts && !curve ? Object.entries(counts.totals).flatMap(([total, n]) => Array.from({ length: +total === score ? n - 1 : n }, (_, i) => ({ total: +total, i }))) : []
  const pile = Math.min(9, 90 / Math.max(1, ...few.map((d) => d.i + 1))) // px for each dot
  const height = curve ? `${curve[step] * 100}%` : `${few.filter((d) => d.total === score).length * pile}px`

  // The torch follows the hill from the bottom of the rock to my score, and lights it on the way.
  useLayoutEffect(() => {
    if (walk !== 'walking' || !curve || !plot.current || !torch.current?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const { width, height: tall } = plot.current.getBoundingClientRect()
    const steps = curve.slice(0, step + 1).map((h, i) => ({ transform: `translate(${((i - step) / 70) * width}px, ${(curve[step] - h) * tall}px)` }))
    const how: KeyframeAnimationOptions = { duration: START + EACH_STEP * step, easing: 'cubic-bezier(.6, 0, .2, 1)' }
    const moves = steps.length > 1 ? [
      torch.current.animate(steps, how),
      lit.current?.animate([{ clipPath: 'inset(-4px 100% 0 0)' }, { clipPath: `inset(-4px ${100 - at}% 0 0)` }], how),
    ] : []
    return () => moves.forEach((m) => m?.cancel())
  }, [walk]) // once, when the walk starts

  const layers = counts && layersOf(counts, score)
  const lines = counts ? crowdLines(counts, mine) : [away ? "The crowd can't be counted right now. We'll try again next time." : "Counting today's crowd…"]
  const label = (name: string, i: number) => {
    const parts = [layers && others(layers[i]), i === here && (layers ? 'and you' : 'you')].filter(Boolean)
    return parts.length ? `${name}: ${parts.join(', ')}` : name
  }
  return (
    <section className={`crowd ${walk} ${ready ? 'ready' : ''}`} aria-label="Today's crowd" style={{ '--walk': `${START + EACH_STEP * step}ms` } as CSSProperties}>
      <div className="crowd-says" role="status">{lines.map((line, i) => (i ? <p key={i}>{line}</p> : <h3 key={i}>{line}</h3>))}</div>
      <div className="cavern">
        <div className="plot" ref={plot} aria-hidden="true">
          {curve && <Hill curve={curve} look="dim" />}
          {curve && <Hill curve={curve} look="lit" box={lit} style={{ clipPath: `inset(-4px ${100 - at}% 0 0)` }} />}
          {few.map(({ total, i }) => <i key={`${total} ${i}`} className="one-player" style={{ left: `${total / 7}%`, bottom: i * pile }} />)}
          <div className="walker" ref={torch} style={{ left: `${at}%`, bottom: height }}>
            <svg className="torch" viewBox="-1 -1 18 23">
              <path d="M8 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C6 6.500 7 8 7 9c1.500-2 1.700-5 1-8z" />
              <path className="heart" d="M8 10c.5 1.800 2.500 2.500 2.500 4.700a2.500 2.500 0 0 1-5 0C5.500 13 7.500 12 8 10z" />
            </svg>
          </div>
        </div>
        {/* The eye gets both ends and my score, right under the torch. Screen readers get all seven layers. */}
        <ol className="ground">
          {BANDS.map((name, i) => {
            const says = i === here ? (counts ? `You, ${score}` : 'You') : !counts ? '' : i === 0 && at > 12 ? '0' : i === 6 && at < 84 ? '700' : ''
            const spot = i === here ? at : i === 0 ? 0 : 100
            return <li key={name} className={i === here ? 'here' : ''} aria-label={label(name, i)} style={{ left: `${spot}%`, transform: `translateX(-${spot}%)` }}>{says && <span>{says}</span>}</li>
          })}
        </ol>
      </div>
      <p className="small-print">{curve ? `Taller rock means more players. ${score > 0 ? 'The lit part scored below you.' : 'The torch is you.'}` : few.length ? 'Each dot is a player. The torch is you. The curve starts at 20 others.' : 'The torch is you.'}</p>
    </section>
  )
}
