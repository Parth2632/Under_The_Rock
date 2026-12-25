import { memo, useEffect, useRef, type ReactNode } from 'react'
import { CaveEngine, type CaveMotion } from './CaveEngine'
import scene from './scene.svg.txt?raw'

// Our own fixed drawing, never user text, so it is safe to insert as HTML.
// Memoised so React never redraws over what the engine has moved.
const Scene = memo(() => <div className="scene" dangerouslySetInnerHTML={{ __html: scene }} />)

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

  useEffect(() => {
    const engine = makeEngine(root.current!)
    ready.current(engine)
    return () => engine.destroy()
  }, [makeEngine])

  return (
    <div className="stage" ref={root}>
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
