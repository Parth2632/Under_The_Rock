import { memo, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { CaveEngine, type CaveMotion } from './CaveEngine'
import { widen } from './rockFace'
import scene from './scene.svg.txt?raw'

// Our own fixed drawing, never user text, so it is safe to insert as HTML.
// Memoised so React never redraws over what the engine has moved.
// Phones get the plain scene. Bigger screens also get rock and sky past its edges, even if the window starts small.
const Scene = memo(() => {
  const [html] = useState(() => (Math.min(window.screen.width, window.screen.height) >= 560 ? widen(scene) : scene))
  return <div className="scene" dangerouslySetInnerHTML={{ __html: html }} />
})

export const makeCaveEngine = (root: HTMLElement): CaveMotion =>
  new CaveEngine(root, { reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches })

interface CaveProps {
  makeEngine: (root: HTMLElement) => CaveMotion
  onReady: (engine: CaveMotion) => void
  header: ReactNode
  /** What hangs on the sign. */
  children: ReactNode
}

export function Cave({ makeEngine, onReady, header, children }: CaveProps) {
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
      <Scene />
      <div className="slab" data-slab="1">
        <i className="rope rope-left" /><i className="rope rope-right" />
        {children}
      </div>
      <header className="head" data-head="1">{header}</header>
      <div className="block" data-block="1" aria-hidden="true" />
    </div>
  )
}
