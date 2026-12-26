import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { crowdLines, rockOf, type Points } from '../game/crowd'
import type { Crowd } from '../game/crowdLink'
import { bandOf, BANDS } from '../game/history'

const TOP_FIRST = BANDS.map((name, layer) => ({ name, layer })).reverse()
const others = (n: number) => `${n} other ${n === 1 ? 'player' : 'players'}`

/** Today's players, each in the layer their score got them to. The torch is me. */
export function CrowdRock({ crowd, date, mine }: { crowd: Crowd; date: string; mine: Points }) {
  const [counts, setCounts] = useState(() => crowd.last(date))
  const [away, setAway] = useState(false)
  const [climb, setClimb] = useState<'waiting' | 'climbing' | ''>(() => (crowd.climbed(date) || typeof IntersectionObserver === 'undefined' ? '' : 'waiting'))
  const rockAt = useRef<HTMLOListElement>(null)
  const scores = mine.map((m) => m.points)
  const score = scores.reduce((a, b) => a + b, 0), here = bandOf(score)

  useEffect(() => {
    let current = true
    void crowd.finish(date, scores).then((found) => {
      if (!current) return
      if (found) setCounts(found); else setAway(true)
    })
    return () => { current = false }
  }, [crowd, date]) // the scores of a finished day never change

  // The climb is the one big moment here, so it waits until someone can see it.
  useEffect(() => {
    if (climb !== 'waiting' || !rockAt.current) return
    const eye = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return
      eye.disconnect()
      crowd.climb(date)
      setClimb('climbing')
    }, { threshold: .8 })
    eye.observe(rockAt.current)
    return () => eye.disconnect()
  }, [climb, crowd, date])

  const rock = counts && rockOf(counts, score)
  const lines = counts ? crowdLines(counts, mine)
    : [away ? "The crowd can't be counted right now. We'll try again next time." : "Counting today's crowd…"]
  const label = (name: string, layer: number) => {
    const parts = [rock && others(rock.others[layer]), layer === here && (rock ? 'and you' : 'you')].filter(Boolean)
    return parts.length ? `${name}: ${parts.join(', ')}` : name
  }
  return (
    <section className={`crowd ${climb}`} aria-label="Today's crowd" style={{ '--here': here } as CSSProperties}>
      <div className="crowd-says" role="status">{lines.map((line, i) => (i ? <p key={i}>{line}</p> : <h3 key={i}>{line}</h3>))}</div>
      <ol className="rock" ref={rockAt}>
        {TOP_FIRST.map(({ name, layer }) => (
          <li key={name} aria-label={label(name, layer)}>
            <span>{name}</span>
            <i style={{ '--dots': rock?.dots[layer] ?? 0 } as CSSProperties} />
          </li>
        ))}
        <svg className="torch" viewBox="0 0 16 20" aria-hidden="true">
          <path d="M8 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C6 6.500 7 8 7 9c1.500-2 1.700-5 1-8z" />
          <path className="heart" d="M8 10c.5 1.800 2.500 2.500 2.500 4.700a2.500 2.500 0 0 1-5 0C5.500 13 7.500 12 8 10z" />
        </svg>
      </ol>
      <p className="small-print">{rock && rock.others.some(Boolean) ? (rock.each === 1 ? 'Each dot is a player. The torch is you.' : `Each dot is about ${rock.each} players. The torch is you.`) : 'The torch is you.'}</p>
    </section>
  )
}
