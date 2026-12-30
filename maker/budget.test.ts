import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openBudget, type Budget } from './budget'

const HOUR = 3_600_000
const groq = { name: 'groq', dayTokens: 160_000, dayRequests: 80 }
let dir = '', file = '', clock = 0, b: Budget
const now = () => clock

beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'budget-')); file = join(dir, 'usage.jsonl'); clock = 1_800_000_000_000; b = openBudget(file, now) })
afterEach(() => { b.close(); rmSync(dir, { recursive: true, force: true }) })

test('ordinary work stops at 80% of the cap, and the last check may use the rest', () => {
  b.spend(groq, 127_000)
  expect(b.allows(groq, 2_000, false)).toBe(false)
  expect(b.allows(groq, 2_000, true)).toBe(true)
  expect(b.allows(groq, 34_000, true)).toBe(false)
})
test('requests have a cap and a reserve too', () => {
  for (let i = 0; i < 64; i++) b.spend(groq, 1)
  expect(b.allows(groq, 1, false)).toBe(false)
  expect(b.allows(groq, 1, true, 16)).toBe(true)
  expect(b.allows(groq, 1, true, 17)).toBe(false)
})
test('use counts for 24 hours, then comes back', () => {
  b.spend(groq, 160_000)
  clock += 23 * HOUR
  expect(b.left(groq).tokens).toBe(0)
  clock += 2 * HOUR
  expect(b.left(groq)).toEqual({ tokens: 160_000, requests: 80 })
})
test('one service never uses up the other', () => {
  b.spend(groq, 160_000)
  expect(b.left({ ...groq, name: 'gemini' }).tokens).toBe(160_000)
})
test('use is still counted after a restart', () => {
  b.spend(groq, 5_000); b.close()
  b = openBudget(file, now)
  expect(b.left(groq)).toEqual({ tokens: 155_000, requests: 79 })
})
test.each(['{oops', '{"at":1}', '{"at":1,"provider":"groq","tokens":"many"}'])('a damaged file stops the run, and is left as it was: %s', (text) => {
  b.close(); writeFileSync(file, `${text}\n`)
  expect(() => openBudget(file, now)).toThrow(/usage file/)
  expect(readFileSync(file, 'utf8')).toBe(`${text}\n`)
  expect(() => openBudget(file, now)).toThrow(/usage file/) // and not "already running": it let go of the lock
})
test('a second run is refused while the first is open', () => {
  expect(() => openBudget(file, now)).toThrow(/already running/)
})
test('a run that was killed does not block the next one', () => {
  b.close(); writeFileSync(`${file}.lock`, '999999999')
  b = openBudget(file, now)
  expect(b.left(groq).requests).toBe(80)
})
test('a service with its own midnight gives everything back then, not 24 hours later', () => {
  const gemini = { name: 'gemini', dayTokens: 160_000, dayRequests: 20, midnight: 'America/Los_Angeles' } // the clock starts at midnight there
  clock += 10 * HOUR
  for (let i = 0; i < 20; i++) b.spend(gemini, 1)
  clock += 13 * HOUR
  expect(b.left(gemini).requests).toBe(0)
  clock += 2 * HOUR // an hour past midnight, 15 hours after the requests
  expect(b.left(gemini).requests).toBe(20)
})
test('requests kept for the picture stories are never used by others, not even at the last check', () => {
  const gemini = { name: 'gemini', dayTokens: 160_000, dayRequests: 20, keep: 10 }
  for (let i = 0; i < 10; i++) b.spend(gemini, 1)
  expect(b.allows(gemini, 1, true)).toBe(false)
  expect(b.allows({ ...gemini, keep: 0 }, 1, false)).toBe(true)
})
