import { beforeEach, expect, test, vi } from 'vitest'
import { makeAccount } from './account'
import { newGame } from './rules'
import { makeStore } from './storage'

const NOW = new Date('2026-12-30T06:00:00Z')
const ok = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status })

/** A small copy of our server. The browser has one cookie, whichever tab is asking. */
function fakeServer() {
  const s = { cookie: '', people: {} as Record<string, { days: string[]; scores: Record<string, object> }>, calls: [] as [string, string, { days?: string[]; scores?: object } | undefined][], broken: 0, before: null as null | (() => Promise<unknown>) }
  const of = (who: string) => (s.people[who] ??= { days: [], scores: {} })
  const get = vi.fn(async (url: RequestInfo | URL, init: RequestInit = {}) => {
    const path = String(url).replace('/api/v1', ''), body = init.body ? JSON.parse(String(init.body)) : undefined
    s.calls.push([init.method ?? 'GET', path, body])
    if (s.broken) { s.broken--; return ok({}, 503) }
    if (path === '/session' && init.method === 'POST') {
      if (body.credential === 'bad') return ok({}, 401)
      s.cookie = body.credential; return ok({ player: `tag-${s.cookie}` })
    }
    if (path === '/session') { s.cookie = ''; return ok(null, 204) }
    if (!s.cookie) return ok({}, 401)
    if (new Headers(init.headers).get('x-player') !== `tag-${s.cookie}`) return ok({}, 409)
    if (path === '/me') { delete s.people[s.cookie]; s.cookie = ''; return ok(null, 204) }
    const mine = of(s.cookie)
    mine.days = [...new Set([...mine.days, ...body.days])].sort(); mine.scores = { ...body.scores, ...mine.scores }
    const answer = ok({ days: mine.days, scores: mine.scores })
    const wait = s.before; s.before = null; await wait?.() // something else happens while the answer is on its way
    return answer
  })
  return { get, s, of }
}
let server: ReturnType<typeof fakeServer>
const start = () => { const store = makeStore(localStorage); return { store, account: makeAccount('id', store, server.get, localStorage, () => NOW) } }
const puts = () => server.s.calls.filter(([method]) => method === 'PUT').map(([, , body]) => body)
const seen = (event = 'utr:account:v1') => window.dispatchEvent(new StorageEvent('storage', { key: event })) // how a browser tells other tabs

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
  server.s.people.good = { days: ['2026-12-27', '2026-12-28'], scores: { '2026-12-28': { India: 70 } } }
  store.finish('2026-12-28'); store.finish('2026-12-30'); store.record('2026-12-28', { India: 0 }); store.record('2026-12-30', { India: 100 })
  const heard = vi.fn(); account.subscribe(heard)
  expect(await account.signIn('good')).toBe(true)
  expect([...store.days()].sort()).toEqual(['2026-12-27', '2026-12-28', '2026-12-30'])
  expect(store.history()['2026-12-28']).toEqual({ India: 70 }) // the first saved score stays
  expect(server.of('good').scores['2026-12-30']).toEqual({ India: 100 })
  expect(account.state()).toEqual({ status: 'in', saved: true }); expect(heard).toHaveBeenCalled()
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
test('days of the digging game are saved beside the old ones', async () => {
  const { store, account } = start()
  store.finish('2026-12-30'); store.record('2026-12-30', { 'Story 1': 100, 'Story 2': 80, 'Story 3': 10 }); store.record('2026-12-28', { Fun: 70 })
  await account.signIn('good')
  expect(server.of('good').scores).toEqual({ '2026-12-28': { Fun: 70 }, '2026-12-30': { 'Story 1': 100, 'Story 2': 80, 'Story 3': 10 } })
})
test('a long history goes in parts the server accepts', async () => {
  const later = () => new Date('2027-06-30T06:00:00Z'), store = makeStore(localStorage)
  for (let i = 0; i < 130; i++) store.finish(new Date(Date.parse('2026-12-26') + i * 864e5).toISOString().slice(0, 10))
  await makeAccount('id', store, server.get, localStorage, later).signIn('good')
  expect(Math.max(...puts().map((b) => b!.days!.length))).toBeLessThanOrEqual(60)
  expect(server.of('good').days).toHaveLength(130)
})
test('a lost server is tried again, and the day waits on the device', async () => {
  vi.useFakeTimers()
  const { store, account } = start(); await account.signIn('good')
  store.finish('2026-12-30'); server.s.broken = 99
  const trying = account.sync(); await vi.runAllTimersAsync()
  expect(await trying).toBe(false); expect(account.state()).toEqual({ status: 'in', saved: false })
  server.s.broken = 0
  expect(await account.sync()).toBe(true); expect(server.of('good').days).toEqual(['2026-12-30'])
})
test('a login that ended is said once and keeps the days here', async () => {
  const { store, account } = start(); store.finish('2026-12-30'); await account.signIn('good')
  server.s.cookie = ''
  expect(await account.sync()).toBe(false)
  expect(account.state().status).toBe('ended'); expect(store.days()).toEqual(['2026-12-30'])
  // Even if the data was deleted on another phone, signing in again sends everything.
  delete server.s.people.good; await account.signIn('good'); expect(server.of('good').days).toEqual(['2026-12-30'])
})
test('signing out saves first, then takes the days off this device, so the next person does not get them', async () => {
  const { store, account } = start()
  store.finish('2026-12-29'); store.record('2026-12-29', { India: 40 }); await account.signIn('good')
  store.finish('2026-12-30'); store.record('2026-12-30', { India: 70 }); store.save('2026-12-30|2026-12-30', newGame())
  expect(await account.signOut()).toBe(true)
  expect(server.of('good').days).toEqual(['2026-12-29', '2026-12-30']); expect(server.s.cookie).toBe('')
  expect(store.days()).toEqual(['2026-12-30']) // today's page is still open
  expect(Object.keys(store.history())).toEqual(['2026-12-30'])
  await account.signIn('other')
  expect(server.of('other')).toEqual({ days: [], scores: {} })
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
  expect(server.of('good').days).toEqual([]); expect(account.state().status).toBe('out'); expect(store.days()).toEqual(['2026-12-30'])
  await account.signIn('good'); expect(server.of('good').days).toEqual(['2026-12-30'])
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

// One browser, two people. Each of these was a real hole, found on 26 December 2026.
const KEPT = ['2026-12-27', '2026-12-28']
async function shared(how: 'ended' | 'erased') {
  const it = start(); it.store.finish('2026-12-27'); it.store.record('2026-12-27', { India: 40 }); await it.account.signIn('good')
  if (how === 'erased') await it.account.erase(); else { it.store.finish('2026-12-28'); server.s.cookie = ''; await it.account.sync() }
  return it
}
test.each(['ended', 'erased'] as const)('when a login has %s, the next person does not get those days', async (how) => {
  const { store, account } = await shared(how)
  expect(await account.signIn('other')).toBe(true)
  expect(server.of('other')).toEqual({ days: [], scores: {} }); expect(store.days()).toEqual([]); expect(store.history()).toEqual({})
  expect(account.state()).toEqual({ status: 'in', saved: true, apart: true })
})
test('days set apart are not lost: they come back when their own player signs in', async () => {
  const { store, account } = await shared('ended')
  await account.signIn('other'); await account.signOut(); await account.signIn('good')
  expect(server.of('good').days).toEqual(KEPT); expect([...store.days()].sort()).toEqual(KEPT); expect(server.of('other').days).toEqual([])
})
test('signing out in one tab reaches the other, and its days do not come back', async () => {
  const one = start(); one.store.finish('2026-12-27'); await one.account.signIn('good')
  const two = start(), heard = vi.fn(); two.account.subscribe(heard)
  await one.account.signOut(); seen()
  expect(heard).toHaveBeenCalled(); expect(two.account.state().status).toBe('out')
  two.store.finish('2026-12-30')
  expect(two.store.days()).toEqual(['2026-12-30'])
})
test('an old tab never saves or deletes as the next person', async () => {
  const one = start(); one.store.finish('2026-12-27'); await one.account.signIn('good')
  const two = start() // never told that anything changed
  await one.account.signOut(); await one.account.signIn('other')
  expect(await two.account.erase()).toBe(false)
  expect(server.s.calls.some(([method, path]) => method === 'DELETE' && path === '/me')).toBe(false) // not even asked
  two.store.finish('2026-12-30'); await two.account.sync()
  expect(server.of('other').days).not.toContain('2026-12-27'); expect(server.of('good').days).toEqual(['2026-12-27'])
})
test('an answer that arrives after a sign out in another tab is dropped', async () => {
  const one = start(); one.store.finish('2026-12-27'); await one.account.signIn('good')
  const two = start()
  server.s.before = () => one.account.signOut()
  expect(await two.account.sync()).toBe(false)
  expect(makeStore(localStorage).days()).toEqual([])
})
test('days the server no longer has are kept apart too, such as after a delete on another phone', async () => {
  const { store, account } = start(); store.finish('2026-12-27'); await account.signIn('good')
  delete server.s.people.good; server.s.cookie = '' // deleted on the other phone, which ends every login
  await account.sync(); expect(account.state().status).toBe('ended')
  await account.signIn('other'); expect(server.of('other').days).toEqual([])
  await account.signOut(); await account.signIn('good')
  expect(store.days()).toEqual(['2026-12-27']); expect(server.of('good').days).toEqual(['2026-12-27'])
})
