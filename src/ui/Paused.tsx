import { useEffect } from 'react'
import type { Pause } from '../day/pauses'

/** Shown instead of the game on a paused day. Only the words: nothing to press, nothing about the game, no sound. */
export function Paused({ pause }: { pause: Pause }) {
  // The bar above the page on a phone goes dark with it.
  useEffect(() => {
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), was = bar?.content
    if (bar) bar.content = '#17100d'
    return () => { if (bar && was) bar.content = was }
  }, [])
  return (
    <main className="paused">
      <div>
        {pause.words.map((p, i) => <p key={i}>{p}</p>)}
        {pause.sources && pause.sources.length > 0 && <p className="from">From: {pause.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>)}</p>}
      </div>
    </main>
  )
}
