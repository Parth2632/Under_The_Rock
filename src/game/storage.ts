import { isDayScore, type DayScore, type History } from './history'

export interface Store {
  /** Counts a played day, with its result if there is one. The same date counts once, and its first result stays. */
  finish(date: string, score?: DayScore): void
  daysPlayed(): number
  /** The dates played, for the streak. */
  days(): string[]
  /** The result of each day, also from the older games. It travels to the player's account and back. */
  history(): History
  /** Adds days from the player's account. Its scores win, because the first saved score of a day stays. */
  join(days: string[], scores: History): void
  /** Takes the days and scores off this device. Today stays, so the page that is open still works. */
  forget(today: string): void
}

const KEY = 'utr:v1'
interface Saved { days: string[]; scores: History }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
function read(text: string | null): Saved {
  const v: unknown = JSON.parse(text ?? '{}')
  if (!isObject(v)) return { days: [], scores: {} }
  const days = Array.isArray(v.days) ? v.days.filter((d) => typeof d === 'string') : []
  const scores: History = {}
  if (isObject(v.scores)) for (const [date, day] of Object.entries(v.scores)) if (isDayScore(day)) scores[date] = day
  return { days, scores }
}

const browserStorage = (): Storage | undefined => {
  try { return window.localStorage } catch { return undefined }
}

/** The days played on this device. If storage is blocked, they last until the page closes. */
export function makeStore(box: Storage | undefined = browserStorage()): Store {
  let saved: Saved = { days: [], scores: {} }
  let unsaved = false // the last write failed, so memory holds more than the disk
  // Another tab may have saved since, so read again before every use. The disk is right, even when it holds less: someone may have signed out there.
  const refresh = () => {
    try {
      const text = box?.getItem(KEY) ?? null
      if (text === null) return
      const disk = read(text)
      saved = !unsaved ? disk : { days: [...new Set([...disk.days, ...saved.days])], scores: { ...saved.scores, ...disk.scores } }
    } catch { /* blocked or damaged: keep what we have */ }
  }
  refresh()

  const write = (next: Saved) => {
    saved = next
    try { box?.setItem(KEY, JSON.stringify(saved)); unsaved = false } catch { unsaved = true /* blocked or full: keep playing */ }
  }
  return {
    finish: (date, score) => {
      refresh()
      const had = saved.days.includes(date)
      if (!had || (score && !saved.scores[date])) write({ days: had ? saved.days : [...saved.days, date], scores: score ? { ...saved.scores, [date]: saved.scores[date] ?? score } : saved.scores })
    },
    daysPlayed: () => { refresh(); return saved.days.length },
    days: () => { refresh(); return saved.days },
    history: () => { refresh(); return saved.scores },
    join: (days, scores) => {
      refresh()
      write({ days: [...new Set([...saved.days, ...days])], scores: { ...saved.scores, ...scores } })
    },
    forget: (today) => {
      refresh()
      write({ days: saved.days.filter((d) => d === today), scores: Object.fromEntries(Object.entries(saved.scores).filter(([d]) => d === today)) })
    },
  }
}
