/** The player's own time for the day. It lives outside React, so a passing second redraws one number and not the whole cave. */
export interface Clock {
  read(): Time
  /** Starts at zero. Does nothing when it already runs. */
  start(): void
  tick(): void
  /** After a skip, which the rules have already added up. */
  skipped(seconds: number): void
  subscribe(heard: () => void): () => void
}
/** `seconds` is missing until the first letter. `skips` counts the skips since the page opened. */
export interface Time { seconds?: number; skips: number }

export function makeClock(seconds?: number): Clock {
  let time: Time = { seconds, skips: 0 }
  const listeners = new Set<() => void>()
  const change = (next: Partial<Time>) => { time = { ...time, ...next }; listeners.forEach((heard) => heard()) }
  return {
    read: () => time,
    start: () => { if (time.seconds === undefined) change({ seconds: 0 }) },
    tick: () => { if (time.seconds !== undefined) change({ seconds: time.seconds + 1 }) },
    skipped: (total) => change({ seconds: total, skips: time.skips + 1 }),
    subscribe: (heard) => { listeners.add(heard); return () => { listeners.delete(heard) } },
  }
}
