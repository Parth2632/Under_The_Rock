import { CATEGORIES } from '../day/types'
import type { Game, Result } from './game'
import { isDayScore, type DayScore, type History } from './history'

export interface Store {
  load(key: string): Game | null
  save(key: string, g: Game): void
  /** Counts a played day. The same date counts once. */
  finish(date: string): void
  daysPlayed(): number
  /** The dates played, for the streak. */
  days(): string[]
  /** Keeps a finished day's points. Only the first go at a day file counts. */
  record(dayDate: string, points: DayScore): void
  history(): History
  /** Adds days from the player's account. Its scores win, because the first saved score of a day stays. */
  join(days: string[], scores: History): void
  /** Takes the days and scores off this device. The day that is open now stays, so its page still works. */
  forget(today: string): void
}

const KEY = 'utr:v1'
/** Keys look like "today|date of the day file", so the backup and the real day can both be saved. */
interface Saved { games: Record<string, Game>; days: string[]; scores: History }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max
const isExtra = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((x) => isObject(x) && typeof x.name === 'string' && CATEGORIES.includes(x.category as never)))
const isResult = (r: unknown): r is Result => isObject(r) && typeof r.points === 'number' && typeof r.solved === 'boolean' && isExtra(r.extra)

function isGame(g: unknown): g is Game {
  return isObject(g) && ['asking', 'told', 'out'].includes(g.phase as string) &&
    isCount(g.index, 6) && Array.isArray(g.results) && g.results.every(isResult) && (g.ends === undefined || isCount(g.ends, Infinity)) &&
    isExtra(g.extra) && (g.best === undefined || isResult(g.best)) && (g.found === undefined || (Array.isArray(g.found) && g.found.every((n) => typeof n === 'string'))) &&
    g.results.length === (g.index as number) + (g.phase === 'asking' ? 0 : 1)
}

function read(text: string | null): Saved {
  const v: unknown = JSON.parse(text ?? '{}')
  if (!isObject(v)) return { games: {}, days: [], scores: {} }
  const days = Array.isArray(v.days) ? v.days.filter((d) => typeof d === 'string') : []
  const games: Record<string, Game> = {}
  if (isObject(v.games)) for (const [key, game] of Object.entries(v.games)) if (isGame(game)) games[key] = game
  const scores: History = {}
  if (isObject(v.scores)) for (const [date, day] of Object.entries(v.scores)) if (isDayScore(day)) scores[date] = day
  return { games, days, scores }
}

const browserStorage = (): Storage | undefined => {
  try { return window.localStorage } catch { return undefined }
}

/** Progress on this device. If storage is blocked, it lasts until the page closes. */
export function makeStore(box: Storage | undefined = browserStorage()): Store {
  let saved: Saved = { games: {}, days: [], scores: {} }
  let unsaved = false // the last write failed, so memory holds more than the disk
  // Another tab may have saved since, so read again before every use. The disk is right, even when it holds less: someone may have signed out there.
  const refresh = () => {
    try {
      const text = box?.getItem(KEY) ?? null
      if (text === null) return
      const disk = read(text)
      saved = !unsaved ? disk : { games: { ...saved.games, ...disk.games }, days: [...new Set([...disk.days, ...saved.days])], scores: { ...saved.scores, ...disk.scores } }
    } catch { /* blocked or damaged: keep what we have */ }
  }
  refresh()

  const write = (next: Saved) => {
    saved = next
    try { box?.setItem(KEY, JSON.stringify(saved)); unsaved = false } catch { unsaved = true /* blocked or full: keep playing */ }
  }
  return {
    load: (key) => { refresh(); return saved.games[key] ?? null },
    save: (key, game) => {
      refresh()
      const today = key.split('|')[0]
      const current = Object.entries(saved.games).filter(([k]) => k.split('|')[0] === today)
      write({ ...saved, games: { ...Object.fromEntries(current), [key]: game } })
    },
    finish: (date) => {
      refresh()
      if (!saved.days.includes(date)) write({ ...saved, days: [...saved.days, date] })
    },
    daysPlayed: () => { refresh(); return saved.days.length },
    days: () => { refresh(); return saved.days },
    record: (dayDate, points) => {
      refresh()
      if (!saved.scores[dayDate]) write({ ...saved, scores: { ...saved.scores, [dayDate]: points } })
    },
    history: () => { refresh(); return saved.scores },
    join: (days, scores) => {
      refresh()
      write({ ...saved, days: [...new Set([...saved.days, ...days])], scores: { ...saved.scores, ...scores } })
    },
    forget: (today) => {
      refresh()
      const open = Object.keys(saved.games).filter((key) => key.startsWith(`${today}|`)).map((key) => key.split('|')[1])
      write({ ...saved, days: saved.days.filter((d) => d === today), scores: Object.fromEntries(Object.entries(saved.scores).filter(([d]) => open.includes(d))) })
    },
  }
}
