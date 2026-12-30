export interface Source { title: string; url: string }

/** A day without the game, after something terrible happened. Parth decides each one and approves its words. */
export interface Pause {
  date: string
  /** The message, one paragraph each. */
  words: string[]
  sources?: Source[]
}

const WAIT_MS = 3000, KEY = 'utr:pauses'
type Box = Pick<Storage, 'getItem' | 'setItem'>
const browserBox = (): Box | undefined => { try { return window.localStorage } catch { return undefined } }

const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v)
const isText = (v: unknown) => typeof v === 'string' && v.trim() !== ''
const isSource = (v: Partial<Source> | null) => isText(v?.title) && isText(v?.url) && v!.url!.startsWith('https://')
const isPause = (v: Partial<Pause> | null): v is Pause =>
  isDate(v?.date) && Array.isArray(v?.words) && v.words.length > 0 && v.words.every(isText) && (v.sources === undefined || (Array.isArray(v.sources) && v.sources.every(isSource)))

/** Leaves out anything that can't be shown, so one bad entry never stops the game. */
export const readPauses = (list: unknown): Pause[] => (Array.isArray(list) ? list.filter(isPause) : [])

/**
 * Every paused day so far. Asked for each time a day opens, because a tab can stay open for days.
 * Without a connection the last list is used: the streak needs it to know which days had no game.
 */
export async function loadPauses(get: typeof fetch = fetch, box: Box | undefined = browserBox()): Promise<Pause[]> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const res = await get(`${import.meta.env.BASE_URL}pauses.json`, { signal: stop.signal, cache: 'no-cache' })
    if (!res.ok) throw new Error(`pauses: ${res.status}`)
    const list = readPauses(await res.json())
    try { box?.setItem(KEY, JSON.stringify(list)) } catch { /* blocked: it is asked for again next time */ }
    return list
  } catch {
    try { return readPauses(JSON.parse(box?.getItem(KEY) ?? '[]')) } catch { return [] }
  } finally { clearTimeout(timer) }
}
