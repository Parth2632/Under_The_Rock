import { useEffect } from 'react'

/** A phone that nobody touches for this long may sleep. The full news read aloud is the longest stretch without a tap, and it is much shorter. */
export const IDLE_MS = 5 * 60_000

/** Keeps the screen on while a story is open: a listener doesn't touch the phone, so it would go to sleep. The phone may refuse, for example to save its battery. */
export function useAwake(): void {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, asking = false, over = false, idle: ReturnType<typeof setTimeout> | undefined
    const letGo = () => { const l = lock; lock = null; void l?.release().catch(() => {}) }
    const hold = async () => {
      clearTimeout(idle); idle = setTimeout(letGo, IDLE_MS)
      if (asking || (lock && !lock.released) || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      asking = true
      try { lock = await navigator.wakeLock.request('screen'); if (over) letGo() } catch { /* the next tap asks again */ }
      asking = false
    }
    const ask = () => void hold()
    ask()
    document.addEventListener('visibilitychange', ask); document.addEventListener('pointerdown', ask)
    return () => { over = true; clearTimeout(idle); document.removeEventListener('visibilitychange', ask); document.removeEventListener('pointerdown', ask); letGo() }
  }, [])
}
