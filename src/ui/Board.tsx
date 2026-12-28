import { useState } from 'react'
import { CATEGORIES, type Accepted } from '../day/types'

const RAREST_FIRST = [...CATEGORIES].reverse()
/** How many a shelf shows at first, so the real story isn't pushed off the screen. */
const PEEK = 5

/** Every answer to an everyday question, rarest first. The ones the player typed are marked and always shown. */
export function Board({ accepted, found = [], whole = false }: { accepted: Accepted[]; found?: string[]; whole?: boolean }) {
  const [open, setOpen] = useState(whole)
  const shelves = RAREST_FIRST.map((c) => {
    const all = accepted.filter((a) => a.category === c)
    const list = [...all.filter((a) => found.includes(a.name)), ...all.filter((a) => !found.includes(a.name))]
    return { c, list: open ? list : list.slice(0, Math.max(PEEK, list.filter((a) => found.includes(a.name)).length)) }
  })
  let n = 0
  return (
    <div className="board">
      <p>{found.length > 0 ? `You found ${found.length} of ${accepted.length}.` : `${accepted.length} answers were hiding here.`}</p>
      {shelves.map(({ c, list }) => (
        <div key={c} className="shelf">
          <span className={`category ${c.toLowerCase()}`}>{c}</span>
          <ul>
            {list.map((a) => {
              const mine = found.includes(a.name)
              return <li key={a.name} className={mine ? 'mine' : ''} style={{ animationDelay: `${120 + n++ * 28}ms` }}>{a.name}{mine && <span className="hidden">, yours</span>}</li>
            })}
          </ul>
        </div>
      ))}
      <p className="small">
        {shelves.some(({ c, list }) => list.length < accepted.filter((a) => a.category === c).length) && <button type="button" className="more" onClick={() => setOpen(true)}>Show all {accepted.length}</button>}
        How rare each one is, is our estimate.
      </p>
    </div>
  )
}
