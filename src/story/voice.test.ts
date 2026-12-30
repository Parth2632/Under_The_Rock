import { canRead, clipName, hush, linesOf, loadClips, read, restsIn, sayingNow, withEveryday, wordTimes } from './voice'
import { readFileSync } from 'node:fs'
import type { StoryFile } from './types'
import { inLang, WORDS } from './words'

const list = (names: string[]) => loadClips((async () => new Response(JSON.stringify(names))) as typeof fetch)
const player = () => { const played: string[] = [], ends: ((whole: boolean) => void)[] = []; return { played, ends, speak: (url: string) => { played.push(url.split('/').pop()!); let end!: (w: boolean) => void; const over = new Promise<boolean>((r) => { end = r }); ends.push(end); return { over, stop: () => end(false) } } } }
const tick = () => new Promise((r) => setTimeout(r))

test('reads the recorded lines in order, and leaves out one that has no recording', async () => {
  await list([clipName('एक', 'hi'), clipName('तीन', 'hi')])
  const p = player(), over = read(['एक', 'दो', 'तीन'], 'hi', p.speak)
  p.ends[0](true); await tick(); expect(p.played).toHaveLength(1) // a breath first
  await vi.waitFor(() => expect(p.played).toHaveLength(2)); p.ends[1](true); await over
  expect(p.played).toEqual([`${clipName('एक', 'hi')}.mp3`, `${clipName('तीन', 'hi')}.mp3`])
})
test('a tap or a new line stops the old one, and nothing after it is read', async () => {
  await list(['a', 'b', 'c'].map((x) => clipName(x, 'en')))
  const p = player(), first = read(['a', 'b'], 'en', p.speak), second = read(['c'], 'en', p.speak); await first
  expect(p.played).toHaveLength(2)
  hush(); await second
})
test('changed words need a new recording, and stars don’t count', async () => {
  expect(clipName('*एक* दिन', 'hi')).toBe(clipName('एक दिन', 'hi'))
  expect(clipName('5 फ़ुट', 'hi')).not.toBe(clipName('6 फ़ुट', 'hi'))
  await list([clipName('एक', 'hi')])
  expect([canRead(['एक'], 'hi'), canRead(['एक', 'दो'], 'hi'), canRead(['एक'], 'en')]).toEqual([true, false, false])
})
test('a broken list means no reading, not a broken game', async () => {
  await loadClips((async () => { throw new Error('offline') }) as unknown as typeof fetch)
  expect(canRead(['एक'], 'hi')).toBe(false)
})
test('every line of the Hindi story is in the list to record, in Hindi', () => {
  const s = inLang(JSON.parse(readFileSync('public/stories/lake.json', 'utf8')) as StoryFile, 'hi')
  expect(linesOf(s, WORDS.hi).filter((l) => !/[\u0900-\u097f]/.test(l))).toEqual([])
})
test('words light up one after another, and go dark when it is stopped', async () => {
  expect(wordTimes('एक रात, या तीन दिन?', 2).every((t, i, all) => t < 2 && t >= (all[i - 1] ?? 0))).toBe(true)
  await list([clipName('one two three', 'en')]); vi.useFakeTimers()
  const over = read(['one two three'], 'en', (_, begun) => { begun({ seconds: 3 }); let end!: (w: boolean) => void; return { over: new Promise((r) => { end = r }), stop: () => end(false) } })
  vi.advanceTimersByTime(130); expect(sayingNow()).toEqual({ line: 'one two three', word: 0 })
  vi.advanceTimersByTime(2000); expect(sayingNow()?.word).toBe(2)
  hush(); vi.useRealTimers(); await over
  expect(sayingNow()).toBeNull()
})

test('a word after a full stop lights up when the speaker goes on, not before', () => {
  const line = 'You pay people to shout. They ask when lunch is.', rests: [number, number][] = [[0, 0.1], [1.32, 1.77], [3.25, 3.4]], t = wordTimes(line, 3.4, rests)
  expect(t).toHaveLength(10); expect(t[0]).toBe(0.1); expect(t[5]).toBe(1.77); expect(t[4]).toBeLessThan(1.32)
  expect(wordTimes('Real cricketers come. Their fee is bigger.', 3, [[0, 0.1], [0.45, 0.6], [1.4, 1.9], [2.9, 3]])[3]).toBe(1.9) // a short stop inside a word is not the end of a sentence
  expect(wordTimes('One day only.', 1.5, [])[0]).toBeCloseTo(0.08)
})
test('it finds the silences of a recording', () => {
  const sound = new Float32Array(3000).map((_, i) => ((i > 200 && i < 1000) || (i > 1500 && i < 2800) ? Math.sin(i) : 0))
  const [a, b, c, ...more] = restsIn(sound, 1000); expect(more).toEqual([]); expect(a[0]).toBe(0); expect(a[1]).toBeCloseTo(0.2, 1); expect(b[0]).toBeCloseTo(1, 1); expect(b[1]).toBeCloseTo(1.5, 1); expect(c[1]).toBeCloseTo(3, 1)
})
test('Hinglish plays the everyday recording, and the Hindi one until that exists', async () => {
  const line = 'यह अंतरिक्ष है', said = 'यह स्पेस है', p = player()
  await list([clipName(line, 'hi')]); void read([line], 'hi', p.speak, () => true)
  await list([clipName(line, 'hi'), clipName(said, 'hi')]); void read([line], 'hi', p.speak, () => true); void read([line], 'hi', p.speak)
  expect(p.played).toEqual([line, said, line].map((l) => `${clipName(l, 'hi')}.mp3`)); hush()
  expect(withEveryday([line, 'यह है'])).toEqual([line, 'यह है', said])
})
