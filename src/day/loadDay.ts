import type { Day } from './types'
import { validateDay } from './validateDay'

const WAIT_MS = 8000

/** Today's date in India as YYYY-MM-DD, whatever the phone's own time zone is. */
export const todayInIndia = (now: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

async function loadFile(name: string, get: typeof fetch): Promise<Day> {
  const res = await get(`${import.meta.env.BASE_URL}days/${name}.json`, { signal: AbortSignal.timeout(WAIT_MS) })
  if (!res.ok) throw new Error(`${name}: ${res.status}`)
  // Some hosts answer a missing file with their home page, so check what came back.
  const day: unknown = await res.json()
  const problems = validateDay(day)
  if (problems.length > 0) throw new Error(`${name}: ${problems.join('; ')}`)
  return day as Day
}

/** Today's questions, or the labelled backup day if they are missing or broken. */
export async function loadDay(now: Date, get: typeof fetch = fetch): Promise<{ day: Day; repeat: boolean }> {
  try {
    return { day: await loadFile(todayInIndia(now), get), repeat: false }
  } catch {
    return { day: await loadFile('backup', get), repeat: true }
  }
}
