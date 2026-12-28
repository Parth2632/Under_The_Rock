import type { CSSProperties } from 'react'
import type { Category } from '../day/types'

/** A small stone in folded paper. Its colour comes from `--stone`; the light always falls from the top left, as in the cave. */
export function Stone({ className = '', style, category }: { className?: string; style?: CSSProperties; /** How rare the answer was. */ category?: Category }) {
  return (
    <svg className={`stone-svg ${className}`} viewBox="0 0 24 24" aria-hidden="true" style={style} data-category={category}>
      <path className="body" d="M5 7 13 2 21 6 23 15 16 22 6 21 1 13Z" />
      <path className="shine" d="M5 7 13 2 11 11 1 13Z" />
      <path className="shine soft" d="M13 2 21 6 23 15 11 11Z" />
      <path className="shade" d="M23 15 16 22 6 21 11 11Z" />
      <path className="shade soft" d="M6 21 1 13 11 11Z" />
    </svg>
  )
}

type Fold = [shape: string, light: number] // light: 1 faces the torch, -1 faces away
/** A boulder of seven uneven pieces, and the way each one moves when it breaks off. */
const PIECES: { folds: Fold[]; move: [number, number] }[] = [
  { move: [-6, -4], folds: [['20 46 44 16 46 52', .9]] },
  { move: [-1, -7], folds: [['44 16 78 10 46 52', .65], ['78 10 78 46 46 52', .3], ['78 46 70 76 46 52', -.1]] },
  { move: [6, -5], folds: [['78 10 108 36 78 46', .12]] },
  { move: [7, 0], folds: [['108 36 78 46 70 76', -.3], ['108 36 116 74 70 76', -.55]] },
  { move: [6, 4], folds: [['116 74 98 98 70 76', -.85]] },
  { move: [0, 5], folds: [['98 98 30 99 70 76', -1], ['30 99 46 52 70 76', -.6]] },
  { move: [-7, 1], folds: [['20 46 46 52 14 84', .35], ['14 84 46 52 30 99', -.2]] },
]

/** The day as one boulder. A cracked question breaks its piece off in its own colour, and light comes through. */
export function DayRock({ pieces }: { pieces: (string | null)[] }) {
  return (
    <svg className="day-rock" viewBox="4 0 122 110" aria-hidden="true">
      <ellipse className="ground-shadow" cx="66" cy="102" rx="58" ry="7" />
      <path className="inside" d="M14 84 20 46 44 16 78 10 108 36 116 74 98 98 30 99Z" />
      {PIECES.map(({ folds, move }, i) => (
        <g key={i} fill={pieces[i] ?? '#5a3b92'} className={pieces[i] ? 'broken' : undefined} style={pieces[i] ? { transform: `translate(${move[0]}px, ${move[1]}px)`, animationDelay: `${420 + i * 55}ms` } : undefined}>
          {folds.map(([shape, light]) => <g key={shape}><path d={`M${shape}Z`} /><path d={`M${shape}Z`} fill={light > 0 ? '#fff' : '#1c1233'} opacity={Math.abs(light) * .42} /></g>)}
        </g>
      ))}
    </svg>
  )
}
