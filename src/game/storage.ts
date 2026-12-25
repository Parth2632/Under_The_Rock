import type { Game, Result } from './game'

export interface Store {
  load(key: string): Game | null
  save(key: string, g: Game): void
  /** Counts a played day. The same date counts once. */
  finish(date: string): void
  daysPlayed(): number
}

const KEY = 'utr:v1'
/** Keys look like "today|date of the day file", so the backup and the real day can both be saved. */
interface Saved { games: Record<string, Game>; days: string[] }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max
const isResult = (r: unknown): r is Result => isObject(r) && typeof r.points === 'number' && typeof r.solved === 'boolean'

function isGame(g: unknown): g is Game {
  return isObject(g) && ['asking', 'told', 'out'].includes(g.phase as string) &&
    isCount(g.index, 6) && isCount(g.wrongs, 3) && isCount(g.unlisted, Infinity) && isCount(g.paidHints, 2) &&
    typeof g.freeHint === 'boolean' && Array.isArray(g.tried) && Array.isArray(g.results) && g.results.every(isResult) &&
    g.results.length === (g.index as number) + (g.phase === 'asking' ? 0 : 1)
}

function read(text: string | null): Saved {
  const v: unknown = JSON.parse(text ?? '{}')
  if (!isObject(v)) return { games: {}, days: [] }
  const days = Array.isArray(v.days) ? v.days.filter((d) => typeof d === 'string') : []
  const games: Record<string, Game> = {}
  if (isObject(v.games)) for (const [key, game] of Object.entries(v.games)) if (isGame(game)) games[key] = game
  return { games, days }
}

const browserStorage = (): Storage | undefined => {
  try { return window.localStorage } catch { return undefined }
}

/** Progress on this device. If storage is blocked, it lasts until the page closes. */
export function makeStore(box: Storage | undefined = browserStorage()): Store {
  let saved: Saved = { games: {}, days: [] }
  // Another tab may have saved since, so read again before every change.
  const refresh = () => {
    try {
      const disk = read(box?.getItem(KEY) ?? null)
      saved = { games: { ...saved.games, ...disk.games }, days: [...new Set([...disk.days, ...saved.days])] }
    } catch { /* blocked or damaged: keep what we have */ }
  }
  refresh()

  const write = (next: Saved) => {
    saved = next
    try { box?.setItem(KEY, JSON.stringify(saved)) } catch { /* blocked or full: keep playing */ }
  }
  return {
    load: (key) => saved.games[key] ?? null,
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
    daysPlayed: () => saved.days.length,
  }
}
