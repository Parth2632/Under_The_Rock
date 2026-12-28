import { makeCrowd } from './crowdLink'

const DATE = '2026-12-26', SCORES = [100, 70, 0, 0, 40, 0, 0]
const answer = (players = 1) => ({ date: DATE, players, totals: { 210: players }, cracked: [players, players, 0, 0, players, 0, 0] })
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const calls = (get: ReturnType<typeof vi.fn>) => get.mock.calls.map(([url, init]) => ({ url: String(url), method: (init as RequestInit)?.method ?? 'GET', body: (init as RequestInit)?.body }))

beforeEach(() => { localStorage.clear(); vi.useFakeTimers() })
afterEach(() => vi.useRealTimers())

test('sends the scores once, with a random id and nothing about the player', async () => {
  const get = vi.fn(async () => reply(answer()))
  const crowd = makeCrowd(get, localStorage)
  const [a, b] = await Promise.all([crowd.finish(DATE, SCORES), crowd.finish(DATE, SCORES)])
  expect(a).toEqual(answer()); expect(b).toEqual(answer())
  expect(calls(get)).toEqual([{ url: expect.stringMatching(/^\/api\/v1\/days\/2026-12-26\/plays\/[0-9a-f]{32}$/), method: 'PUT', body: JSON.stringify({ scores: SCORES }) }])
})
test('a failed send tries again with the same id, waiting longer each time', async () => {
  const get = vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(reply({}, 503)).mockResolvedValueOnce(reply(answer()))
  const done = makeCrowd(get, localStorage).finish(DATE, SCORES)
  await vi.advanceTimersByTimeAsync(1900); expect(get).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(200); expect(get).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(4000); expect(get).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(3000)
  expect(await done).toEqual(answer())
  expect(new Set(calls(get).map((c) => c.url)).size).toBe(1)
})
test('a silent server is given up on, and the score waits for the next visit with the same id', async () => {
  const silent = vi.fn((_url: unknown, init?: RequestInit) => new Promise<Response>((_, no) => init?.signal?.addEventListener('abort', () => no(new Error('stopped')))))
  const done = makeCrowd(silent as unknown as typeof fetch, localStorage).finish(DATE, SCORES)
  await vi.advanceTimersByTimeAsync(30000)
  expect(await done).toBeNull()
  const get = vi.fn(async () => reply(answer()))
  expect(await makeCrowd(get, localStorage).finish(DATE, SCORES)).toEqual(answer())
  expect(calls(get)[0].url).toBe(calls(silent)[0].url)
})
test('a refused score is not sent again and again', async () => {
  const get = vi.fn(async () => reply({}, 422))
  expect(await makeCrowd(get, localStorage).finish(DATE, SCORES)).toBeNull()
  expect(get).toHaveBeenCalledTimes(1)
})
test('a second look only reads, and keeps the bigger count', async () => {
  await makeCrowd(async () => reply(answer(5)), localStorage).finish(DATE, SCORES)
  const older = vi.fn(async () => reply(answer(3)))
  const again = makeCrowd(older, localStorage)
  expect(again.last(DATE)).toEqual(answer(5))
  expect(await again.finish(DATE, SCORES)).toEqual(answer(5))
  expect(calls(older)).toEqual([{ url: `/api/v1/days/${DATE}`, method: 'GET', body: undefined }])
  expect(await makeCrowd(async () => { throw new Error('offline') }, localStorage).finish(DATE, SCORES)).toEqual(answer(5))
})
test('a broken or lying answer is not shown', async () => {
  for (const bad of [{ hello: 1 }, { ...answer(), players: 99 }, { ...answer(0), totals: {} }]) {
    localStorage.clear()
    const done = makeCrowd(async () => reply(bad), localStorage).finish(DATE, SCORES)
    await vi.advanceTimersByTimeAsync(30000)
    expect(await done).toBeNull()
  }
})
test('starting a day wakes the server, and sends yesterday if it is still waiting', async () => {
  const off = makeCrowd(async () => { throw new Error('offline') }, localStorage).finish(DATE, SCORES)
  await vi.advanceTimersByTimeAsync(30000); await off
  const get = vi.fn(async () => reply(answer()))
  makeCrowd(get, localStorage).wake('2026-12-27')
  await vi.advanceTimersByTimeAsync(0)
  expect(calls(get).map((c) => `${c.method} ${c.url.split('/')[4]}`)).toEqual(['GET 2026-12-27', 'PUT 2026-12-26'])
})
test('the climb plays once a day, and old days are cleared', async () => {
  const crowd = makeCrowd(async () => reply(answer()), localStorage)
  await crowd.finish(DATE, SCORES)
  expect(crowd.climbed(DATE)).toBe(false)
  crowd.climb(DATE)
  expect(makeCrowd(fetch, localStorage).climbed(DATE)).toBe(true)
  const later = makeCrowd(async () => reply({ ...answer(), date: '2026-12-29' }), localStorage)
  await later.finish('2026-12-29', SCORES)
  expect(localStorage.getItem('utr:crowd:v1')).not.toContain(DATE)
})
test('blocked or damaged storage never breaks the end page', async () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } } as unknown as Storage
  const crowd = makeCrowd(async () => reply(answer()), blocked)
  expect(await crowd.finish(DATE, SCORES)).toEqual(answer())
  crowd.climb(DATE); expect(crowd.climbed(DATE)).toBe(true)
  for (const text of ['{oops', 'null', '[]', `{"${DATE}":5}`, `{"${DATE}":{"id":"../../me","sent":true}}`]) {
    localStorage.setItem('utr:crowd:v1', text)
    const get = vi.fn(async () => reply(answer()))
    expect(await makeCrowd(get, localStorage).finish(DATE, SCORES)).toEqual(answer())
    expect(calls(get)[0].url).toMatch(/plays\/[0-9a-f]{32}$/)
  }
})
test('a second device still gets the graph, though only the first score of the day was counted', async () => {
  const other = { ...answer(), totals: { 700: 1 } }
  const get = vi.fn(async () => new Response(JSON.stringify(other), { status: 200 }))
  expect(await makeCrowd(get as unknown as typeof fetch, undefined).finish(DATE, [100, 70, 40, 0, 0, 0, 0])).toEqual(other)
  expect(get).toHaveBeenCalledTimes(1)
})
