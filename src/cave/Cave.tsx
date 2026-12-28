import { memo, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { Topic } from '../day/types'
import { CaveEngine, type CaveMotion } from './CaveEngine'
import { dayWall } from './dayWall'
import { NEAR, widen } from './rockFace'
import { propsFor, roomCss } from './rooms'
import scene from './scene.svg.txt?raw'

// Our own fixed drawing, never user text, so it is safe to insert as HTML.
// Memoised so React never redraws over what the engine has moved.
// Every screen gets rock and sky past the cave's edges. Phones get only a little, so they stay quick.
const Scene = memo(({ today }: { today: string }) => {
  const [html] = useState(() => (Math.max(Math.min(window.screen.width, window.screen.height), Math.min(window.innerWidth, window.innerHeight)) >= 560 ? widen(dayWall(scene, today)) : widen(dayWall(scene, today), NEAR)))
  return <div className="scene" dangerouslySetInnerHTML={{ __html: html }} />
})

/** What changes from room to room. The new room is dark for a moment, as if the torch has just come in. */
const Room = memo(({ topic }: { topic: Topic | null }) => (
  <>
    <style>{roomCss(scene, topic)}</style>
    <svg className="layer" data-near="1" aria-hidden="true" width="390" height="844" viewBox="0 0 390 844" dangerouslySetInnerHTML={{ __html: propsFor(topic) }} />
    <div className="dusk" key={topic} />
  </>
))

export const makeCaveEngine = (root: HTMLElement): CaveMotion =>
  new CaveEngine(root, { reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches })

interface CaveProps {
  makeEngine: (root: HTMLElement) => CaveMotion
  onReady: (engine: CaveMotion) => void
  /** The player's date. Each day has its own wall. */
  today: string
  /** The kind of news on the sign, or null at the end of the day. */
  topic: Topic | null
  header: ReactNode
  /** What hangs on the sign. */
  children: ReactNode
}

export function Cave({ today, makeEngine, onReady, topic, header, children }: CaveProps) {
  const root = useRef<HTMLDivElement>(null)
  const ready = useRef(onReady)
  ready.current = onReady
  const motion = useRef<CaveMotion | null>(null)

  /** Where the finger is, in the drawing's own 390 x 844 space. Null when it is on the sign or header. */
  const spot = (e: PointerEvent): [number, number] | null => {
    if ((e.target as Element).closest('.slab, .head')) return null
    const box = e.currentTarget.getBoundingClientRect(), scale = box.width / 390 || 1
    return [(e.clientX - box.left) / scale, (e.clientY - box.top) / scale]
  }

  useEffect(() => {
    const engine = makeEngine(root.current!)
    motion.current = engine
    ready.current(engine)
    return () => engine.destroy()
  }, [makeEngine])

  return (
    <div
      className="stage" ref={root}
      onPointerDown={(e) => { const at = spot(e); if (at) motion.current?.knock(...at) }}
      onPointerMove={(e) => { const at = spot(e); if (at) motion.current?.torch(...at) }}
    >
      <Scene today={today} />
      <Room topic={topic} />
      <div className="slab" data-slab="1">
        <i className="cast" data-cast="1" />
        <i className="rope rope-left" /><i className="rope rope-right" />
        {children}
      </div>
      <header className="head" data-head="1">{header}</header>
      <div className="block" data-block="1" aria-hidden="true" />
    </div>
  )
}
