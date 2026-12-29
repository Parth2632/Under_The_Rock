// @vitest-environment node
import { readFileSync } from 'node:fs'
import { loadPauses, readPauses } from './pauses'

const good = { date: '2027-03-04', words: ['Something terrible happened.', 'We do not feel like playing today.'] }
const answer = (body: string, status = 200) => vi.fn(async () => new Response(body, { status })) as unknown as typeof fetch
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }

test('every pause in the real file can be shown', () => {
  const file = JSON.parse(readFileSync('public/pauses.json', 'utf8'))
  expect(readPauses(file)).toHaveLength(file.length)
})
test('a pause needs a real date and some words, and its sources must be safe links', () => {
  expect(readPauses([good])).toEqual([good])
  for (const bad of [{ ...good, date: '2027-02-30' }, { ...good, date: 'soon' }, { ...good, words: [] }, { ...good, words: [' '] }, { ...good, words: 'text' }, { ...good, sources: [{ title: 'x', url: 'javascript:alert(1)' }] }, null, 5]) expect(readPauses([bad, good])).toEqual([good])
  expect(readPauses('no')).toEqual([])
})
test('asks for a fresh list each time, so a tab left open for days hears about a pause', async () => {
  const get = answer(JSON.stringify([good]))
  expect(await loadPauses(get, memory())).toEqual([good])
  expect(get).toHaveBeenCalledWith(expect.stringContaining('pauses.json'), expect.objectContaining({ cache: 'no-cache' }))
})
test('without a connection it uses the last list, so a streak never looks broken', async () => {
  const kept = memory()
  await loadPauses(answer(JSON.stringify([good])), kept)
  expect(await loadPauses(vi.fn(async () => { throw new Error('offline') }) as unknown as typeof fetch, kept)).toEqual([good])
  expect(await loadPauses(answer('<html>', 200), kept)).toEqual([good])
  expect(await loadPauses(answer('', 404), memory())).toEqual([])
})
test('a slow list never holds the game back for long', async () => {
  vi.useFakeTimers()
  const slow = vi.fn((_: string, o: RequestInit) => new Promise((_, no) => o.signal!.addEventListener('abort', () => no(new Error('stopped'))))) as unknown as typeof fetch
  const list = loadPauses(slow, memory())
  await vi.advanceTimersByTimeAsync(3000)
  expect(await list).toEqual([])
  vi.useRealTimers()
})
