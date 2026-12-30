import type { CSSProperties } from 'react'
import type { Chosen } from '../story/chose'
import { hill, othersIn, place, type Mine } from '../story/graph'
import { GRAPH, type Look } from '../story/words'

/** Everybody's score today as a hill, with mine marked. Without other players it shows my own last seven days. `counts` is undefined while the server is asked, and null when there is no answer. */
export function DayGraph({ counts, mine, played, week, look }: { counts: Chosen | null | undefined; mine: Mine; /** How many are right on the page now. Playing again never moves the mark. */ played: number; week: { day: string; share: number | null }[]; look: Look }) {
  const t = GRAPH[look], others = othersIn(counts, mine), where = place(counts, mine), at = (n: number) => `${((n + 0.5) / (mine.of + 1)) * 100}%`
  if (!others) return (
    <figure className="graph">
      <figcaption>{counts === undefined ? t.counting : counts ? t.first : t.week}</figcaption>
      <div className="plot days" aria-hidden="true">{week.map((d, i) => <i key={i} className={i === week.length - 1 ? 'lit' : ''} style={{ height: d.share === null ? 0 : `${Math.max(6, d.share * 100)}%`, '--i': i * 3 } as CSSProperties} />)}</div>
      <div className="axis days" aria-hidden="true">{week.map((d, i) => <span key={i}>{d.day}</span>)}</div>
    </figure>
  )
  const line = where.kind === 'share' ? t.share(where.percent) : where.kind === 'count' ? t.count(where.beat, where.others) : where.kind === 'best' ? t.best(others) : where.kind === 'usual' ? t.usual(where.score, mine.of) : t.first
  const curve = hill(counts!, mine), scores = counts!.right!.slice(0, mine.of + 1), pile = Math.min(18, 72 / Math.max(...scores))
  return (
    <figure className="graph">
      <figcaption>{line}</figcaption>
      <div className="plot" aria-hidden="true">
        {curve ? curve.map((h, i) => <i key={i} className={i / 2 < mine.right + 1 ? 'lit' : ''} style={{ height: `${Math.max(1, Math.round(h * 16)) / 16 * 100}%`, '--i': i } as CSSProperties} />)
          : scores.flatMap((n, score) => Array.from({ length: n }, (_, i) => <b key={`${score} ${i}`} className={score === mine.right && i === n - 1 ? 'me' : ''} style={{ left: at(score), bottom: i * pile, height: pile - 3, width: `${72 / (mine.of + 1)}%` }} />))}
        <span className="here" style={{ left: at(mine.right) }} />
      </div>
      <div className="axis" aria-hidden="true">
        {mine.right > 2 && <span style={{ left: at(0) }}>0</span>}<strong style={{ left: at(mine.right), transform: `translateX(-${(mine.right / mine.of) * 100}%)` }}>{played === mine.right ? t.you(mine.right) : t.firstTry(mine.right)}</strong>{mine.right < mine.of - 2 && <span style={{ left: at(mine.of) }}>{mine.of}</span>}
      </div>
    </figure>
  )
}
