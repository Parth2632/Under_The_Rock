import type { Game, Result } from './game'

export interface Store {
  load(key: string): Game | null
  save(key: string, g: Game): void
  /** Counts a played day. The same date counts once. */
  finish(date: string): void
  daysPlayed(): number
}

const KEY = 'utr:v1'
interface Saved { key?: string; game?: Game; days: string[] }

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
  if (!isObject(v)) return { days: [] }
  const days = Array.isArray(v.days) ? v.days.filter((d) => typeof d === 'string') : []
  return typeof v.key === 'string' && isGame(v.game) ? { key: v.key, game: v.game, days } : { days }
}

const browserStorage = (): Storage | undefined => {
  try { return window.localStorage } catch { return undefined }
}

/** Progress on this device. If storage is blocked, it lasts until the page closes. */
export function makeStore(box: Storage | undefined = browserStorage()): Store {
  let saved: Saved = { days: [] }
  try { saved = read(box?.getItem(KEY) ?? null) } catch { /* blocked or damaged: start fresh */ }

  const write = (change: Partial<Saved>) => {
    saved = { ...saved, ...change }
    try { box?.setItem(KEY, JSON.stringify(saved)) } catch { /* blocked or full: keep playing */ }
  }
  return {
    load: (key) => (saved.key === key && saved.game ? saved.game : null),
    save: (key, game) => write({ key, game }),
    finish: (date) => { if (!saved.days.includes(date)) write({ days: [...saved.days, date] }) },
    daysPlayed: () => saved.days.length,
  }
}
