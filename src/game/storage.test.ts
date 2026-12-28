import { newGame, play } from './game'
import { makeStore } from './storage'

const g = play(newGame(), { type: 'start', now: 1_800_000_000_000 })
beforeEach(() => localStorage.clear())
const boxWith = (text: string) => { localStorage.setItem('utr:v1', text); return localStorage }
const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } } as unknown as Storage

test('progress comes back after a refresh', () => {
  makeStore(localStorage).save('2026-12-26', g)
  expect(makeStore(localStorage).load('2026-12-26')).toEqual(g)
})
test('a game saved by the version with tries and hints still opens', () => {
  const old = { phase: 'asking', index: 1, wrongs: 1, unlisted: 0, paidHints: 1, freeHint: false, tried: ['x'], seconds: 40, results: [{ points: 70, solved: true, answer: 'Petrol' }] }
  expect(makeStore(boxWith(JSON.stringify({ games: { 'a|b': old }, days: [], scores: {} }))).load('a|b')).toMatchObject({ phase: 'asking', index: 1, results: old.results })
})
test('a new date starts fresh', () => {
  const s = makeStore(localStorage)
  s.save('2026-12-26', g)
  expect(s.load('2026-12-27')).toBeNull()
})
test('a day counts once, and missed days take nothing', () => {
  const s = makeStore(localStorage)
  s.finish('2026-12-26'); s.finish('2026-12-26'); s.finish('2026-12-30')
  expect(makeStore(localStorage).daysPlayed()).toBe(2)
})
test('saving a game keeps the days played', () => {
  const s = makeStore(localStorage)
  s.finish('2026-12-26'); s.save('2026-12-27', g)
  expect(s.daysPlayed()).toBe(1)
})
test('blocked storage still remembers this visit', () => {
  const s = makeStore(blocked)
  expect(s.load('x')).toBeNull()
  s.finish('2026-12-26')
  expect(s.daysPlayed()).toBe(1)
})
test.each(['{oops', 'null', '[]', '{"days":5,"game":7}', '{"days":[],"key":"x","game":{"phase":"asking"}}'])('damaged storage is ignored: %s', (text) => {
  expect(makeStore(boxWith(text)).daysPlayed()).toBe(0)
  expect(makeStore(boxWith(text)).load('x')).toBeNull()
})

test('playing the backup keeps the real day saved', () => {
  const s = makeStore(localStorage)
  s.save('2026-12-26|2026-12-26', g)
  s.save('2026-12-26|2000-01-01', newGame())
  expect(makeStore(localStorage).load('2026-12-26|2026-12-26')).toEqual(g)
})
test('games from older days are cleared', () => {
  const s = makeStore(localStorage)
  s.save('2026-12-26|2026-12-26', g); s.save('2026-12-27|2026-12-27', g)
  expect(makeStore(localStorage).load('2026-12-26|2026-12-26')).toBeNull()
})
test('a second tab never loses a played day', () => {
  const a = makeStore(localStorage), b = makeStore(localStorage)
  a.finish('2026-12-26'); b.finish('2026-12-27')
  expect(makeStore(localStorage).daysPlayed()).toBe(2)
})
test('the played dates can be read back for the streak', () => {
  const s = makeStore(localStorage)
  s.finish('2026-12-26'); s.finish('2026-12-27')
  expect(makeStore(localStorage).days()).toEqual(['2026-12-26', '2026-12-27'])
})
test('answers judged while playing come back too, and damaged ones are ignored', () => {
  const game = { ...g, found: ['Lassi'], extra: [{ name: 'Lassi', category: 'Rare' }] }
  const put = (extra: unknown) => boxWith(JSON.stringify({ games: { 'a|b': { ...game, extra } }, days: [], scores: {} }))
  expect(makeStore(put(game.extra)).load('a|b')).toMatchObject({ extra: game.extra })
  expect(makeStore(put([{ name: 5 }])).load('a|b')).toBeNull()
})
