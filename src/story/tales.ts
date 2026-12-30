import type { Picks } from './trial'

/* Which picture stories a day has. A day without a list, or with a broken one, is an ordering day, as before. */
export interface Tale { date: string; stories: string[]; /** The story yesterday that today asks one thing about. */ old?: string }
const WAIT_MS = 5000, KEY = 'utr:tale', ID = /^[a-z][a-z0-9-]{0,39}$/
type Box = Pick<Storage, 'getItem' | 'setItem'>
const browserBox = (): Box | undefined => { try { return window.localStorage } catch { return undefined } }
const isId = (v: unknown): v is string => typeof v === 'string' && ID.test(v)

export function readTale(v: unknown, date: string): Tale | null {
  const t = v as Partial<Tale> | null
  if (typeof t !== 'object' || t === null || t.date !== date || !Array.isArray(t.stories) || !t.stories.length || t.stories.length > 3 || !t.stories.every(isId) || new Set(t.stories).size !== t.stories.length) return null
  return { date, stories: t.stories, ...(isId(t.old) && !t.stories.includes(t.old) && { old: t.old }) }
}
export async function loadTale(date: string, get: typeof fetch = fetch): Promise<Tale | null> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const res = await get(`${import.meta.env.BASE_URL}tales/${date}.json`, { signal: stop.signal, cache: 'no-cache' })
    return res.ok ? readTale(await res.json(), date) : null
  } catch { return null } finally { clearTimeout(timer) }
}

/** What was picked today: 0, 1, or -1 when the time ran out. Yesterday's picks are dropped. */
export function loadPicks(date: string, box: Box | undefined = browserBox()): Picks {
  try {
    const saved = JSON.parse(box?.getItem(KEY) ?? 'null') as { date?: unknown; picks?: unknown } | null
    if (saved?.date !== date || typeof saved.picks !== 'object' || saved.picks === null) return {}
    return Object.fromEntries(Object.entries(saved.picks).filter(([, p]) => Array.isArray(p) && p.length <= 5 && p.every((n) => n === 0 || n === 1 || n === -1)))
  } catch { return {} }
}
export function savePicks(date: string, picks: Picks, box: Box | undefined = browserBox()): void { try { box?.setItem(KEY, JSON.stringify({ date, picks })) } catch { /* blocked: it lasts until the page closes */ } }

/** The day before or after a date. */
export const dayFrom = (date: string, days: number): string => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)
const LAST = 'utr:tale-last'
/** How much of yesterday was right, from 0 to 1, or null when this device didn't finish yesterday. */
export function yesterday(today: string, box: Box | undefined = browserBox()): number | null {
  try { const v = JSON.parse(box?.getItem(LAST) ?? 'null') as { days?: Record<string, unknown> } | null, share = v?.days?.[dayFrom(today, -1)]; return typeof share === 'number' && share >= 0 && share <= 1 ? share : null } catch { return null }
}
/** Keeps today's result for tomorrow. Yesterday's stays too, so opening today again says the same. */
export function keepShare(today: string, share: number, box: Box | undefined = browserBox()): void {
  const before = yesterday(today, box)
  try { box?.setItem(LAST, JSON.stringify({ days: { ...(before !== null && { [dayFrom(today, -1)]: before }), [today]: share } })) } catch { /* blocked: tomorrow simply starts without a greeting */ }
}
