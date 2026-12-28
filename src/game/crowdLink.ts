import { isCounts, type Counts } from './crowd'
import { ask, json, Refused, sleep, WAITS } from './server'

/** Sends a finished day's scores and brings back the crowd. The game never waits for it. */
export interface Crowd {
  /** Called when a day starts, so a sleeping server is awake by the end. Also sends yesterday if it's still waiting. */
  wake(today: string): void
  /** The day's counts with me in them, or null when the server can't be reached. */
  finish(date: string, scores: number[]): Promise<Counts | null>
  /** The counts from the last look. */
  last(date: string): Counts | null
  climbed(date: string): boolean
  climb(date: string): void
}

/** The id is random and new each day, so plays can't be joined to a person. */
interface Entry { id: string; scores: number[]; counts?: Counts; climbed?: boolean }
type Saved = Record<string, Entry>

const KEY = 'utr:crowd:v1'

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
const dayBefore = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - 864e5).toISOString().slice(0, 10)

function read(text: string | null): Saved {
  const v: unknown = JSON.parse(text ?? '{}')
  const saved: Saved = {}
  if (typeof v !== 'object' || v === null) return saved
  for (const [date, e] of Object.entries(v as Record<string, Partial<Entry> | null>)) {
    if (!e || typeof e.id !== 'string' || !/^[0-9a-f]{32}$/.test(e.id) || !Array.isArray(e.scores)) continue
    saved[date] = { id: e.id, scores: e.scores, climbed: e.climbed === true, ...(isCounts(e.counts, date) ? { counts: e.counts } : {}) }
  }
  return saved
}

const browserStorage = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeCrowd(get: typeof fetch = (...a) => fetch(...a), box: Storage | undefined = browserStorage()): Crowd {
  let saved: Saved = {}
  const refresh = () => { try { saved = { ...saved, ...read(box?.getItem(KEY) ?? null) } } catch { /* blocked or damaged: keep what we have */ } }
  const write = (date: string, entry: Entry) => {
    refresh()
    const kept = Object.entries(saved).filter(([d]) => d >= dayBefore(date))
    saved = { ...Object.fromEntries(kept), [date]: entry }
    try { box?.setItem(KEY, JSON.stringify(saved)) } catch { /* blocked or full: it lasts until the page closes */ }
  }
  refresh()

  async function send(date: string, entry: Entry): Promise<Counts | null> {
    const { id, scores, counts: before } = entry
    for (let turn = 0; ; turn++) {
      try {
        // Already counted, so only read. Otherwise the same id makes a repeat harmless.
        const answer = before ? await ask(get, `/days/${date}`) : await ask(get, `/days/${date}/plays/${id}`, json('PUT', { scores }))
        // My own total can be missing: only a player's first score of the day counts, and that can come from another device.
        if (!isCounts(answer, date) || !answer.players) throw new Error('not our counts')
        const counts = before && before.players > answer.players ? before : answer
        write(date, { ...(saved[date] ?? entry), counts })
        return counts
      } catch (e) {
        if (before) return before
        if (e instanceof Refused || turn === WAITS.length) return null
        await sleep(WAITS[turn])
      }
    }
  }

  const going = new Map<string, Promise<Counts | null>>()
  const finish = (date: string, scores: number[]) => {
    const already = going.get(date)
    if (already) return already
    refresh()
    const entry = saved[date] ?? { id: newId(), scores }
    if (!saved[date]) write(date, entry)
    const answer = send(date, entry)
    going.set(date, answer)
    void answer.then((counts) => { if (!counts) going.delete(date) })
    return answer
  }

  return {
    wake: (today) => {
      ask(get, `/days/${today}`).catch(() => { /* it's only a knock on the door */ })
      const waiting = saved[dayBefore(today)]
      if (waiting && !waiting.counts) void finish(dayBefore(today), waiting.scores)
    },
    finish,
    last: (date) => saved[date]?.counts ?? null,
    climbed: (date) => saved[date]?.climbed ?? false,
    climb: (date) => { refresh(); if (saved[date]) write(date, { ...saved[date], climbed: true }) },
  }
}
