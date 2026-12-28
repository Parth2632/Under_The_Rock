import type { Day } from './types'
import { validateDay } from './validateDay'

const WAIT_MS = 8000

/** Today's date in India as YYYY-MM-DD, whatever the phone's own time zone is. */
export const todayInIndia = (now: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** The file is missing or broken, so trying again won't help. */
class BadFile extends Error {}

async function loadFile(name: string, get: typeof fetch): Promise<Day> {
  const stop = new AbortController() // AbortSignal.timeout is missing on older phones
  const timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const res = await get(`${import.meta.env.BASE_URL}days/${name}.json`, { signal: stop.signal })
    if (!res.ok) throw res.status >= 500 ? new Error(`${name}: ${res.status}`) : new BadFile(`${name}: ${res.status}`)
    const text = await res.text()
    // Some hosts answer a missing file with their home page, so check what came back.
    let day: unknown
    try { day = JSON.parse(text.replaceAll('₹ ', '₹\u00a0')) } // so "₹ 2,00,000" never splits over two lines
    catch { throw new BadFile(`${name}: not a day file`) }
    const problems = validateDay(day)
    if (problems.length > 0) throw new BadFile(`${name}: ${problems.join('; ')}`)
    return day as Day
  } finally { clearTimeout(timer) }
}

/**
 * Today's questions, or the labelled backup day if they are missing or broken.
 * If today was already started, a weak connection fails instead, so the player can try again and keep their place.
 */
export async function loadDay(now: Date, get: typeof fetch = fetch, started = false): Promise<{ day: Day; repeat: boolean }> {
  try {
    return { day: await loadFile(todayInIndia(now), get), repeat: false }
  } catch (e) {
    if (started && !(e instanceof BadFile)) throw e
    return { day: await loadFile('backup', get), repeat: true }
  }
}
