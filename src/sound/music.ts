/**
 * Plays background music made in the browser, so there is no file to load or license.
 * Each part is drawn once ahead of time, so playing it costs almost nothing. The notes are in `evening.ts`.
 */
const TAIL = 1.5, RATE = 24000

/** The music to play: its parts, what comes next, and how long a part is. */
export interface Book<P extends string> { next: (heard: readonly P[]) => P; perform: (ctx: BaseAudioContext, part: P) => void; lasts: number }

/** Plays parts one after another until it is stopped. */
export function makePlayer<P extends string>(ctx: BaseAudioContext, out: AudioNode, Offline: typeof OfflineAudioContext, book: Book<P>) {
  const drawn = new Map<P, Promise<AudioBuffer>>(), sounding = new Set<AudioBufferSourceNode>()
  const draw = (part: P) => {
    if (!drawn.has(part)) {
      const paper = new Offline(1, Math.ceil((book.lasts + TAIL) * RATE), RATE)
      book.perform(paper, part)
      drawn.set(part, paper.startRendering())
    }
    return drawn.get(part)!
  }
  const level = ctx.createGain()
  level.connect(out)
  let run = 0, timer: ReturnType<typeof setTimeout> | undefined
  let heard: P[] = []

  const go = async (mine: number, at: number) => {
    const part = book.next(heard)
    let buffer: AudioBuffer
    try { buffer = await draw(part) } catch { return } // too old to draw it: the game goes on without music
    if (mine !== run) return
    heard = [...heard.slice(-3), part]
    const start = Math.max(at, ctx.currentTime + 0.05), n = ctx.createBufferSource()
    n.buffer = buffer; n.connect(level); n.start(start)
    sounding.add(n); n.onended = () => sounding.delete(n)
    const soon = () => { // the clock stands still while the page is hidden, so look at it instead of trusting a timer
      if (mine !== run) return
      if (start + book.lasts - ctx.currentTime < 3) void go(mine, start + book.lasts)
      else timer = setTimeout(soon, 1000)
    }
    timer = setTimeout(soon, 1000)
  }
  return {
    start() {
      if (run % 2) return
      run++; heard = []
      level.gain.cancelScheduledValues(ctx.currentTime)
      level.gain.setValueAtTime(0.0001, ctx.currentTime)
      level.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2)
      void go(run, ctx.currentTime + 0.1)
    },
    stop() {
      if (!(run % 2)) return
      run++
      clearTimeout(timer)
      const t = ctx.currentTime // it fades out, because a cut sounds like a fault
      level.gain.cancelScheduledValues(t)
      level.gain.setTargetAtTime(0.0001, t, 0.12)
      sounding.forEach((n) => { n.onended = null; n.stop(t + 0.5) })
      sounding.clear()
    },
    /** Steps back for a moment, so the sound that matters is clear. */
    duck(lasts: number) {
      if (!(run % 2)) return
      const t = ctx.currentTime
      level.gain.cancelScheduledValues(t)
      level.gain.setTargetAtTime(0.35, t, 0.04)
      level.gain.setTargetAtTime(1, t + lasts, 0.35)
    },
  }
}
