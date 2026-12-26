import { todayInIndia } from '../day/loadDay'
import { isDayScore, type DayScore, type History } from './history'
import { ask, json, Refused, sleep, WAITS } from './server'
import type { Store } from './storage'

/** `ended` means the login ran out. The days are still on this device. */
export interface AccountState { status: 'out' | 'in' | 'ended'; /** Every day here is on the server too. */ saved: boolean }

/** Keeps the days played in the player's account. The game never needs it and never waits for it. */
export interface Account {
  readonly clientId: string
  state(): AccountState
  subscribe(heard: () => void): () => void
  /** `credential` is the signed note from Google's button. False when it didn't work. */
  signIn(credential: string): Promise<boolean>
  /** Sends new days and brings back days from other devices. */
  sync(): Promise<boolean>
  /** Saves, signs out, and takes the days off this device. */
  signOut(): Promise<boolean>
  /** Deletes everything on the server. The days on this device stay. */
  erase(): Promise<boolean>
}

const KEY = 'utr:account:v1'
const FIRST_DAY = '2026-12-26' // the server refuses older days
const MOST = 50 // days in one call. The server takes 60.
const LIMIT = 8000 // ms. Longer than for the crowd, because the player asked for this and is waiting.
const POINTS = [0, 40, 70, 100]

/** `sent` is what the server has. `skip` belongs to whoever signed out here, so it never goes into the next account. */
interface Saved { status: AccountState['status']; sent: { days: string[]; scores: string[] }; skip: string[] }
const EMPTY: Saved = { status: 'out', sent: { days: [], scores: [] }, skip: [] }

const isDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
const dates = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isDate) : [])

function read(text: string | null): Saved {
  const v = JSON.parse(text ?? 'null') as Partial<Saved> | null
  if (!v || (v.status !== 'in' && v.status !== 'ended' && v.status !== 'out')) return EMPTY
  return { status: v.status, sent: { days: dates(v.sent?.days), scores: dates(v.sent?.scores) }, skip: dates(v.skip) }
}
function isReply(v: unknown): v is { days: string[]; scores: History } {
  const r = v as { days?: unknown; scores?: unknown } | null
  return Array.isArray(r?.days) && r.days.every(isDate) && typeof r.scores === 'object' && r.scores !== null && !Array.isArray(r.scores) &&
    Object.entries(r.scores).every(([date, score]) => isDate(date) && isDayScore(score))
}

const browserStorage = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeAccount(clientId: string, store: Store, get: typeof fetch = (...a) => fetch(...a), box: Storage | undefined = browserStorage(), now = () => new Date()): Account {
  let mine = EMPTY
  try { mine = read(box?.getItem(KEY) ?? null) } catch { /* blocked or damaged: start signed out */ }

  /** What the server doesn't have yet. One bad day would make it refuse the whole call, so those stay here. */
  const waiting = () => {
    const today = todayInIndia(now()), fits = (d: string) => isDate(d) && d >= FIRST_DAY && d <= today && !mine.skip.includes(d)
    const goodScore = (s: DayScore) => Object.values(s).every((p) => POINTS.includes(p))
    return {
      days: store.days().filter((d) => fits(d) && !mine.sent.days.includes(d)),
      scores: Object.entries(store.history()).filter(([d, s]) => fits(d) && goodScore(s) && !mine.sent.scores.includes(d)),
    }
  }
  const nothingWaits = () => { const { days, scores } = waiting(); return mine.status === 'in' && days.length + scores.length === 0 }

  const listeners = new Set<() => void>()
  let state: AccountState = { status: mine.status, saved: nothingWaits() }
  const change = (next: Partial<Saved> = {}) => {
    mine = { ...mine, ...next }
    try { box?.setItem(KEY, JSON.stringify(mine)) } catch { /* blocked: it lasts until the page closes */ }
    state = { status: mine.status, saved: nothingWaits() }
    listeners.forEach((heard) => heard())
  }

  async function sendAll(): Promise<boolean> {
    if (mine.status !== 'in') return false
    if (!nothingWaits()) change()
    for (let turn = 0; ;) {
      try {
        const { days, scores } = waiting()
        const answer = await ask(get, '/me/days', { ...json('PUT', { days: days.slice(0, MOST), scores: Object.fromEntries(scores.slice(0, MOST)) }), limit: LIMIT })
        if (!isReply(answer) || !days.slice(0, MOST).every((d) => answer.days.includes(d)) || !scores.slice(0, MOST).every(([d]) => answer.scores[d])) throw new Error('not our days')
        store.join(answer.days, answer.scores)
        change({ sent: { days: answer.days, scores: Object.keys(answer.scores) } })
        if (nothingWaits()) return true
      } catch (e) {
        if (e instanceof Refused) { if (e.status === 401) change({ status: 'ended' }); return false }
        if (turn === WAITS.length) return false
        await sleep(WAITS[turn++])
      }
    }
  }

  // One thing at a time, so a sync can't finish after a sign out and bring the days back.
  let line: Promise<unknown> = Promise.resolve()
  const inTurn = (work: () => Promise<boolean>): Promise<boolean> => {
    const done = line.then(work).catch(() => false)
    line = done
    return done
  }

  return {
    clientId,
    state: () => state,
    subscribe: (heard) => { listeners.add(heard); return () => listeners.delete(heard) },
    signIn: (credential) => inTurn(async () => {
      await ask(get, '/session', { ...json('POST', { credential }), limit: LIMIT })
      change({ status: 'in', sent: EMPTY.sent })
      void inTurn(sendAll)
      return true
    }).then(async (worked) => { if (worked) await line; return worked }),
    sync: () => (mine.status === 'in' ? inTurn(sendAll) : Promise.resolve(false)),
    signOut: () => inTurn(async () => {
      if (!(await sendAll())) return false
      await ask(get, '/session', { method: 'DELETE', limit: LIMIT })
      store.forget(todayInIndia(now()))
      change({ status: 'out', sent: EMPTY.sent, skip: [...new Set([...mine.skip, ...store.days(), ...Object.keys(store.history())])] })
      return true
    }),
    erase: () => inTurn(async () => {
      try { await ask(get, '/me', { method: 'DELETE', limit: LIMIT }) } catch (e) {
        if (e instanceof Refused && e.status === 401) change({ status: 'ended' })
        return false
      }
      change({ status: 'out', sent: EMPTY.sent })
      return true
    }),
  }
}
