import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

/**
 * Keeps each service inside its free daily limit, with some always held back.
 * The last fifth is only for the last check, so a day never gets stuck one step from the end.
 */
export const HELD_BACK = 0.2
/** Counting back a full day is safe for a service whose reset time we don't know. */
const DAY = 24 * 3_600_000
/** Milliseconds since midnight on the clock of that place. */
const sinceMidnight = (now: number, zone: string) => {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(now).split(':').map(Number)
  return (h * 3600 + m * 60 + s) * 1000 + (now % 1000)
}

export interface Limit { name: string; dayTokens: number; dayRequests: number
  /** Where the service's day starts at midnight. After a late run, counting 24 hours would hold back requests it already gave back. */
  midnight?: string
  /** Requests this job must leave for somebody else, even at the last check. */
  keep?: number
}
export interface Use { at: number; provider: string; tokens: number }
export interface Budget {
  /** Is there room for this? `last` may use the part held back. */
  allows(p: Limit, tokens: number, last: boolean, requests?: number): boolean
  /** Saves one request and its tokens at once, so a crash can't lose it. */
  spend(p: Limit, tokens: number): void
  left(p: Limit): { tokens: number; requests: number }
  close(): void
}

const isUse = (v: unknown): v is Use => {
  const u = v as Use | null
  return typeof u?.at === 'number' && typeof u.provider === 'string' && typeof u.tokens === 'number'
}

/** A damaged file must never look like "nothing used yet". */
export function readUses(file: string): Use[] {
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((line, i) => {
    try {
      const use: unknown = JSON.parse(line)
      if (isUse(use)) return use
    } catch { /* said below */ }
    throw new Error(`Line ${i + 1} of the usage file ${file} is damaged. Fix or delete that line, then run again.`)
  })
}

export function leftOf(uses: Use[], p: Limit, now: number): { tokens: number; requests: number } {
  const from = p.midnight ? now - sinceMidnight(now, p.midnight) : now - DAY + 1
  const mine = uses.filter((u) => u.provider === p.name && u.at >= from)
  return { tokens: Math.max(0, p.dayTokens - mine.reduce((sum, u) => sum + u.tokens, 0)), requests: Math.max(0, p.dayRequests - mine.length) }
}

const alive = (pid: number): boolean => {
  try { process.kill(pid, 0); return true } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM' }
}

/** One run at a time, so two can't spend the same tokens. */
function lock(file: string): void {
  for (let attempt = 1; ; attempt++) {
    try { writeFileSync(file, String(process.pid), { flag: 'wx' }); return } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
    }
    const pid = Number(readFileSync(file, 'utf8'))
    if (attempt > 1 || !pid || alive(pid)) throw new Error(`Another run is already running. If you are sure it isn't, delete ${file}`)
    rmSync(file, { force: true }) // its program is gone
  }
}

export function openBudget(file: string, now: () => number = Date.now): Budget {
  const lockFile = `${file}.lock`
  lock(lockFile)
  let uses: Use[]
  try { uses = readUses(file) } catch (e) { rmSync(lockFile, { force: true }); throw e }
  let open = true
  const left = (p: Limit) => leftOf(uses, p, now())
  return {
    left,
    allows: (p, tokens, last, requests = 1) => {
      const room = left(p), held = last ? 0 : HELD_BACK
      return room.tokens - tokens >= p.dayTokens * held && room.requests - requests >= Math.max(p.dayRequests * held, p.keep ?? 0)
    },
    spend: (p, tokens) => {
      const use = { at: now(), provider: p.name, tokens }
      uses.push(use)
      appendFileSync(file, `${JSON.stringify(use)}\n`)
    },
    close: () => { if (open) rmSync(lockFile, { force: true }); open = false },
  }
}
