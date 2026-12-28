import type { Accepted } from '../day/types'

/** How many notes fit on the wall without covering the question. */
const ROOM = 5

/** The answers found so far, pinned to the wall above the answer box, so digging fills it up. */
export function Pins({ accepted, found }: { accepted: Accepted[]; found: string[] }) {
  if (!found.length) return null
  const newest = [...found].reverse(), more = newest.length - ROOM
  return (
    <ul className="pins" aria-label="Your answers so far">
      {newest.slice(0, ROOM).map((name) => <li key={name} className={accepted.find((a) => a.name === name)?.category?.toLowerCase() ?? ''}>{name}</li>)}
      {more > 0 && <li key="more">+{more} more</li>}
    </ul>
  )
}
