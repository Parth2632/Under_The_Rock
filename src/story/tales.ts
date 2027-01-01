import type { Picks } from './load'

/* Which picture stories a day has. A day without a list, or with a broken one, plays an earlier day again. */
export interface Tale { date: string; stories: string[]; /** The story yesterday that today asks one thing about. */ old?: string; /** An earlier day again, because this one has no new stories. */ again?: true }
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
  const find = async (d: string) => { const r = await get(`${import.meta.env.BASE_URL}tales/${d}.json`, { signal: stop.signal }); return r.ok ? readTale(await r.json(), d) : null }
  try {
    const res = await get(`${import.meta.env.BASE_URL}tales/${date}.json`, { signal: stop.signal, cache: 'no-cache' })
    if (res.status === 404) return await earlier(date, find)
    if (!res.ok) return null // the server is in trouble, so trying again may help
    return readTale(await res.json().catch(() => null), date) ?? await earlier(date, find)
  } catch { return null } finally { clearTimeout(timer) }
}
const FIRST = '2026-12-30', APART = 5, FAR = 30
/** A day without new stories plays an older day again: the longest ago of 5, 10, 15 … 30 days back. When none of those had stories, one of the first five days, which always do.
 *  Every step is 5 days, so two days in a row can never be the same. */
export async function earlier(date: string, find: (date: string) => Promise<Tale | null>): Promise<Tale | null> {
  const past = Math.round((Date.parse(date) - Date.parse(FIRST)) / 86_400_000)
  if (past < APART) return null
  const days = [...Array(FAR / APART)].map((_, i) => past - FAR + i * APART).filter((n) => n >= 0), last = past % APART
  const found = await Promise.all([...new Set([...days, last])].map((n) => find(dayFrom(FIRST, n)).catch(() => null))), was = found.find((t) => t)
  if (!was) return null
  // One story, like every day. A day that had two gives them in turns, so old stories last longer.
  const turn = Math.round((Date.parse(date) - Date.parse(was.date)) / 86_400_000 / APART)
  return { date, stories: [was.stories[(turn - 1) % was.stories.length]], again: true }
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
const LAST = 'utr:tale-last', isShare = (n: unknown): n is number => typeof n === 'number' && n >= 0 && n <= 1
/** How much was right on the last seven days, from 0 to 1, oldest first. Null for a day this device didn't finish. */
export function lastWeek(today: string, box: Box | undefined = browserBox()): (number | null)[] {
  let days: Record<string, unknown> = {}
  try { days = (JSON.parse(box?.getItem(LAST) ?? 'null') as { days?: Record<string, unknown> } | null)?.days ?? {} } catch { /* unreadable: an empty week */ }
  return Array.from({ length: 7 }, (_, i) => { const n = days[dayFrom(today, i - 6)]; return isShare(n) ? n : null })
}
export const yesterday = (today: string, box: Box | undefined = browserBox()): number | null => lastWeek(today, box)[5]
/** Keeps today's result for the week's graph and for tomorrow's greeting. The first result of a day stays, also after playing again. */
export function keepShare(today: string, share: number, box: Box | undefined = browserBox()): void {
  const kept = lastWeek(today, box).map((n, i) => [dayFrom(today, i - 6), i === 6 ? n ?? share : n] as const).filter(([, n]) => n !== null)
  try { box?.setItem(LAST, JSON.stringify({ days: Object.fromEntries(kept) })) } catch { /* blocked: tomorrow simply starts without a greeting */ }
}
