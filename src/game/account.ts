import { todayInIndia } from '../day/loadDay'
import { isDayScore, type DayScore, type History } from './history'
import { ask, json, Refused, sleep, WAITS } from './server'
import type { Store } from './storage'

/** `ended` means the login ran out. The days are still on this device. */
export interface AccountState { status: 'out' | 'in' | 'ended'; /** Every day here is on the server too. */ saved: boolean; /** The days that were here belong to someone else, and are kept apart. */ apart?: true }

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

interface Days { days: string[]; scores: History }
/**
 * `player` is the server's tag for whoever the days on this device belong to. It stays after a login ends or a delete.
 * `sent` is what the server has. `skip` is the open day of the last person, so it never goes into the next account.
 * `apart` holds days that were never sent, until the person they belong to signs in again.
 */
interface Saved { status: AccountState['status']; player: string; sent: { days: string[]; scores: string[] }; skip: string[]; apart: Record<string, Days> }
const EMPTY: Saved = { status: 'out', player: '', sent: { days: [], scores: [] }, skip: [], apart: {} }

const TAG = /^[\w-]{1,64}$/
const isDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
const dates = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isDate) : [])

function read(text: string | null): Saved {
  const v = JSON.parse(text ?? 'null') as Partial<Saved> | null
  if (!v || (v.status !== 'in' && v.status !== 'ended' && v.status !== 'out')) return EMPTY
  const apart = Object.fromEntries(Object.entries(v.apart ?? {}).filter(([tag, days]) => TAG.test(tag) && isReply(days)))
  return { status: v.status, player: typeof v.player === 'string' ? v.player : '', apart, sent: { days: dates(v.sent?.days), scores: dates(v.sent?.scores) }, skip: dates(v.skip) }
}
function isReply(v: unknown): v is Days {
  const r = v as { days?: unknown; scores?: unknown } | null
  return Array.isArray(r?.days) && r.days.every(isDate) && typeof r.scores === 'object' && r.scores !== null && !Array.isArray(r.scores) &&
    Object.entries(r.scores).every(([date, score]) => isDate(date) && isDayScore(score))
}

const browserStorage = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeAccount(clientId: string, store: Store, get: typeof fetch = (...a) => fetch(...a), box: Storage | undefined = browserStorage(), now = () => new Date()): Account {
  let mine = EMPTY
  /** Another tab may have signed in or out, so this runs before every step. True when it's a different person now. */
  const reload = (): boolean => {
    const before = mine
    try { const text = box?.getItem(KEY); if (text) mine = read(text) } catch { /* blocked or damaged: keep what we have */ }
    return before.player !== mine.player || (before.status === 'in') !== (mine.status === 'in')
  }
  reload()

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
  const tell = (apart = false) => {
    state = { status: mine.status, saved: nothingWaits(), ...(apart ? { apart: true } : {}) }
    listeners.forEach((heard) => heard())
  }
  const change = (next: Partial<Saved> = {}, apart = Boolean(state.apart) && !next.status) => {
    mine = { ...mine, ...next }
    try { box?.setItem(KEY, JSON.stringify(mine)) } catch { /* blocked: it lasts until the page closes */ }
    tell(apart)
  }
  // Other tabs hear about it when this one saves.
  const fromOtherTab = (e: StorageEvent) => { if (e.key === KEY && reload()) tell() }
  const asMe = () => ({ 'x-player': mine.player })

  async function sendAll(): Promise<boolean> {
    if (reload()) tell()
    if (mine.status !== 'in') return false
    if (!nothingWaits()) tell(state.apart)
    for (let turn = 0; ;) {
      const { player } = mine
      try {
        const { days, scores } = waiting()
        const call = json('PUT', { days: days.slice(0, MOST), scores: Object.fromEntries(scores.slice(0, MOST)) })
        const answer = await ask(get, '/me/days', { ...call, headers: { ...call.headers, ...asMe() }, limit: LIMIT })
        reload()
        if (mine.status !== 'in' || mine.player !== player) { tell(); return false } // signed out in another tab while we waited
        if (!isReply(answer) || !days.slice(0, MOST).every((d) => answer.days.includes(d)) || !scores.slice(0, MOST).every(([d]) => answer.scores[d])) throw new Error('not our days')
        store.join(answer.days, answer.scores)
        change({ sent: { days: answer.days, scores: Object.keys(answer.scores) } })
        if (nothingWaits()) return true
      } catch (e) {
        if (e instanceof Refused) { if (e.status === 401 || e.status === 409) { reload(); if (mine.status === 'in' && mine.player === player) change({ status: 'ended', sent: EMPTY.sent }) } return false }
        if (turn === WAITS.length) return false
        await sleep(WAITS[turn++])
        if (reload()) { tell(); return false }
      }
    }
  }

  /** Takes the days off this device. The open day stays on the page, so it must be skipped from now on. */
  const leave = () => { store.forget(todayInIndia(now())); return [...new Set([...mine.skip, ...store.days(), ...Object.keys(store.history())])] }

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
    subscribe: (heard) => {
      if (!listeners.size) window.addEventListener('storage', fromOtherTab)
      listeners.add(heard)
      return () => { listeners.delete(heard); if (!listeners.size) window.removeEventListener('storage', fromOtherTab) }
    },
    signIn: (credential) => inTurn(async () => {
      const answer = await ask(get, '/session', { ...json('POST', { credential }), limit: LIMIT }) as { player?: unknown } | null
      const player = answer?.player
      if (typeof player !== 'string' || !TAG.test(player)) return false
      reload()
      const { [player]: back, ...apart } = mine.apart, stranger = mine.player !== '' && mine.player !== player
      let { skip } = mine
      if (stranger) {
        // The days here are someone else's. Set aside what the server never got, and take the rest off this device.
        const { days, scores } = waiting()
        if (days.length + scores.length) apart[mine.player] = { days, scores: Object.fromEntries(scores) }
        skip = leave()
      }
      if (back) { store.join(back.days, back.scores); skip = skip.filter((d) => !back.days.includes(d) && !back.scores[d]) }
      change({ status: 'in', player, sent: EMPTY.sent, skip, apart }, stranger)
      void inTurn(sendAll)
      return true
    }).then(async (worked) => { if (worked) await line; return worked }),
    sync: () => (reload(), mine.status === 'in' ? inTurn(sendAll) : Promise.resolve(false)),
    signOut: () => inTurn(async () => {
      if (reload()) { tell(); return false } // the page showed someone else
      if (!(await sendAll())) return false
      await ask(get, '/session', { method: 'DELETE', limit: LIMIT })
      change({ status: 'out', player: '', sent: EMPTY.sent, skip: leave() })
      return true
    }),
    erase: () => inTurn(async () => {
      if (reload()) { tell(); return false } // the page showed someone else, so this isn't theirs to delete
      try { await ask(get, '/me', { method: 'DELETE', headers: asMe(), limit: LIMIT }) } catch (e) {
        if (e instanceof Refused && (e.status === 401 || e.status === 409)) change({ status: 'ended', sent: EMPTY.sent })
        return false
      }
      change({ status: 'out', sent: EMPTY.sent })
      return true
    }),
  }
}
