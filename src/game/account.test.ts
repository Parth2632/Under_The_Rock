import { beforeEach, expect, test, vi } from 'vitest'
import { makeAccount } from './account'
import { newGame } from './game'
import { makeStore } from './storage'

const NOW = new Date('2026-12-30T06:00:00Z')
const ok = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status })

/** A small copy of our server: it joins days, and only answers while the cookie is good. */
function fakeServer() {
  const s = { cookie: false, days: [] as string[], scores: {} as Record<string, object>, calls: [] as [string, string, { days?: string[]; scores?: object; credential?: string } | undefined][], broken: 0 as number }
  const get = vi.fn(async (url: RequestInfo | URL, init: RequestInit = {}) => {
    const path = String(url).replace('/api/v1', ''), body = init.body ? JSON.parse(String(init.body)) : undefined
    s.calls.push([init.method ?? 'GET', path, body])
    if (s.broken) { s.broken--; return ok({}, 503) }
    if (path === '/session' && init.method === 'POST') { if (body.credential !== 'good') return ok({}, 401); s.cookie = true; return ok(null, 204) }
    if (path === '/session') { s.cookie = false; return ok(null, 204) }
    if (!s.cookie) return ok({}, 401)
    if (path === '/me') { s.cookie = false; s.days = []; s.scores = {}; return ok(null, 204) }
    s.days = [...new Set([...s.days, ...body.days])].sort(); s.scores = { ...body.scores, ...s.scores }
    return ok({ days: s.days, scores: s.scores })
  })
  return { ...{ get }, s }
}
let server: ReturnType<typeof fakeServer>
const start = () => { const store = makeStore(localStorage); return { store, account: makeAccount('id', store, server.get, localStorage, () => NOW) } }
const puts = () => server.s.calls.filter(([method]) => method === 'PUT').map(([, , body]) => body)

beforeEach(() => { localStorage.clear(); server = fakeServer(); vi.useRealTimers() })

test('nothing is sent before someone signs in', async () => {
  const { store, account } = start()
  store.finish('2026-12-30')
  expect(await account.sync()).toBe(false)
  expect(server.get).not.toHaveBeenCalled()
  expect(account.state()).toEqual({ status: 'out', saved: false })
})
test('signing in joins this device with the saved days', async () => {
  const { store, account } = start()
  server.s.days = ['2026-12-27', '2026-12-28']; server.s.scores = { '2026-12-28': { India: 70 } }
  store.finish('2026-12-28'); store.finish('2026-12-30'); store.record('2026-12-28', { India: 0 }); store.record('2026-12-30', { India: 100 })
  const seen = vi.fn(); account.subscribe(seen)
  expect(await account.signIn('good')).toBe(true)
  expect([...store.days()].sort()).toEqual(['2026-12-27', '2026-12-28', '2026-12-30'])
  expect(store.history()['2026-12-28']).toEqual({ India: 70 }) // the first saved score stays
  expect(server.s.scores['2026-12-30']).toEqual({ India: 100 })
  expect(account.state()).toEqual({ status: 'in', saved: true }); expect(seen).toHaveBeenCalled()
})
test('a refused sign-in changes nothing', async () => {
  const { account } = start()
  expect(await account.signIn('bad')).toBe(false)
  expect(account.state().status).toBe('out')
})
test('later, only new days are sent, and a reload stays signed in', async () => {
  const first = start(); first.store.finish('2026-12-29'); await first.account.signIn('good')
  const { store, account } = start()
  expect(account.state().status).toBe('in')
  store.finish('2026-12-30'); await account.sync()
  expect(puts().at(-1)!.days).toEqual(['2026-12-30'])
})
test('backup, future, damaged and impossible days never spoil the rest', async () => {
  const { store, account } = start()
  for (const day of ['2026-12-20', '2026-12-29', '2027-01-05', '2026-13-45', 'rock']) store.finish(day)
  store.record('2000-01-01', { India: 40 }); store.record('2026-12-29', { India: 40 }); store.record('2026-12-28', { India: 55 })
  await account.signIn('good')
  expect(puts()[0]).toEqual({ days: ['2026-12-29'], scores: { '2026-12-29': { India: 40 } } })
  expect(account.state().saved).toBe(true)
})
test('a long history goes in parts the server accepts', async () => {
  const later = () => new Date('2027-06-30T06:00:00Z'), store = makeStore(localStorage)
  for (let i = 0; i < 130; i++) store.finish(new Date(Date.parse('2026-12-26') + i * 864e5).toISOString().slice(0, 10))
  await makeAccount('id', store, server.get, localStorage, later).signIn('good')
  expect(Math.max(...puts().map((b) => b!.days!.length))).toBeLessThanOrEqual(60)
  expect(server.s.days).toHaveLength(130)
})
test('a lost server is tried again, and the day waits on the device', async () => {
  vi.useFakeTimers()
  const { store, account } = start(); await account.signIn('good')
  store.finish('2026-12-30'); server.s.broken = 99
  const trying = account.sync(); await vi.runAllTimersAsync()
  expect(await trying).toBe(false); expect(account.state()).toEqual({ status: 'in', saved: false })
  server.s.broken = 0
  expect(await account.sync()).toBe(true); expect(server.s.days).toEqual(['2026-12-30'])
})
test('a login that ended is said once and keeps the days here', async () => {
  const { store, account } = start(); store.finish('2026-12-30'); await account.signIn('good')
  server.s.cookie = false
  expect(await account.sync()).toBe(false)
  expect(account.state().status).toBe('ended'); expect(store.days()).toEqual(['2026-12-30'])
  // Even if the data was deleted on another phone, signing in again sends everything.
  server.s.days = []; await account.signIn('good'); expect(server.s.days).toEqual(['2026-12-30'])
})
test('signing out saves first, then takes the days off this device, so the next person does not get them', async () => {
  const { store, account } = start()
  store.finish('2026-12-29'); store.record('2026-12-29', { India: 40 }); await account.signIn('good')
  store.finish('2026-12-30'); store.record('2026-12-30', { India: 70 }); store.save('2026-12-30|2026-12-30', newGame())
  expect(await account.signOut()).toBe(true)
  expect(server.s.days).toEqual(['2026-12-29', '2026-12-30']); expect(server.s.cookie).toBe(false)
  expect(store.days()).toEqual(['2026-12-30']) // today's page is still open
  expect(Object.keys(store.history())).toEqual(['2026-12-30'])
  server.s.days = []; server.s.scores = {} // somebody else's account
  await account.signIn('good')
  expect(server.s.days).toEqual([]); expect(server.s.scores).toEqual({})
})
test('signing out does nothing when the server is lost, so no day is lost', async () => {
  vi.useFakeTimers()
  const { store, account } = start(); store.finish('2026-12-29'); await account.signIn('good')
  server.s.broken = 99
  const trying = account.signOut(); await vi.runAllTimersAsync()
  expect(await trying).toBe(false); expect(account.state().status).toBe('in'); expect(store.days()).toEqual(['2026-12-29'])
})
test('delete empties the server, and the streak stays on this device', async () => {
  const { store, account } = start(); store.finish('2026-12-30'); await account.signIn('good')
  expect(await account.erase()).toBe(true)
  expect(server.s.days).toEqual([]); expect(account.state().status).toBe('out'); expect(store.days()).toEqual(['2026-12-30'])
  await account.signIn('good'); expect(server.s.days).toEqual(['2026-12-30'])
})
test('a delete that failed never says it worked', async () => {
  const { account } = start(); await account.signIn('good'); server.s.broken = 1
  expect(await account.erase()).toBe(false); expect(account.state().status).toBe('in')
})
test('a strange answer is not trusted', async () => {
  vi.useFakeTimers()
  const { store, account } = start(); await account.signIn('good')
  store.finish('2026-12-30'); server.get.mockImplementation(async () => ok({ days: ['<b>'], scores: 4 }))
  const trying = account.sync(); await vi.runAllTimersAsync()
  expect(await trying).toBe(false); expect(store.days()).toEqual(['2026-12-30'])
})
