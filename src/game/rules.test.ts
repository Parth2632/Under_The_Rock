import { begin, dig, isGame, knock, mix, move, newGame, next, place, pointsFor, score, SECONDS, type Game } from './rules'

const NOW = 1_800_000_000_000
const RIGHT = [0, 1, 2, 3, 4, 5]
const playing = (order: number[], more: Partial<Game> = {}): Game => ({ ...begin(newGame(), NOW), order, ...more })

test('no card starts in its right place, so the first look gives nothing away', () => {
  for (let i = 0; i < 300; i++) {
    const order = mix()
    expect([...order].sort()).toEqual(RIGHT)
    order.forEach((id, at) => expect(id).not.toBe(at))
  }
})
test('a story gets 120 seconds, counted from when the cards have landed', () => {
  const g = begin(newGame(), NOW)
  expect(g.phase).toBe('play'); expect(g.ends).toBe(NOW + SECONDS * 1000); expect(SECONDS).toBe(120)
})
test('starting again changes nothing, so a reload never gives new time or new cards', () => {
  const g = begin(newGame(), NOW)
  expect(begin(g, NOW + 60_000)).toBe(g)
})
test('10 metres for each card in its place, and 100 for all six', () => {
  expect(pointsFor([1, 2, 3, 4, 5, 0], false)).toBe(0)
  expect(pointsFor([0, 2, 1, 3, 5, 4], false)).toBe(20)
  expect(pointsFor([0, 1, 2, 3, 5, 4], false)).toBe(40)
  expect(pointsFor(RIGHT, false)).toBe(100)
  expect(pointsFor(RIGHT, true)).toBe(80) // after a knock that helped
})
test('knock locks the right cards, once a story', () => {
  const g = knock(playing([0, 2, 1, 3, 5, 4]))
  expect(g.solid).toEqual([0, 3]); expect(g.knocked).toBe(true); expect(g.helped).toBe(true)
  expect(knock({ ...g, order: RIGHT })).toEqual({ ...g, order: RIGHT }) // the second knock says nothing
})
test('a knock on a finished order costs nothing', () => {
  const g = knock(playing(RIGHT))
  expect(g.helped).toBe(false); expect(pointsFor(g.order, g.helped)).toBe(100)
})
test('a dragged card goes around the locked ones', () => {
  expect(place([0, 2, 1, 3, 5, 4], [0, 3], 4, 1)).toEqual([0, 4, 2, 3, 1, 5])
  expect(place([0, 2, 1, 3, 5, 4], [0, 3], 4, 0)).toEqual([0, 4, 2, 3, 1, 5]) // the locked top card stays
})
test('two cards swap, but never a locked one', () => {
  const g = playing([5, 4, 3, 2, 1, 0])
  expect(move(g, [0, 4, 3, 2, 1, 5]).order).toEqual([0, 4, 3, 2, 1, 5])
  const locked = playing([0, 2, 1, 3, 5, 4], { solid: [0, 3], knocked: true, helped: true })
  expect(move(locked, [2, 0, 1, 3, 5, 4])).toBe(locked)
  expect(move(g, [0, 0, 1, 2, 3, 4])).toBe(g) // not the same six cards
})
test('digging gives one result, whatever is pressed after it', () => {
  const g = dig(playing([0, 2, 1, 3, 5, 4]))
  expect(g.phase).toBe('dug'); expect(g.results).toEqual([{ order: [0, 2, 1, 3, 5, 4], points: 20 }])
  expect(dig(g)).toBe(g); expect(knock(g)).toBe(g); expect(move(g, RIGHT)).toBe(g)
})
test('time running out counts the cards as they lie', () => {
  expect(dig(playing([0, 2, 1, 3, 5, 4]), true).results[0]).toEqual({ order: [0, 2, 1, 3, 5, 4], points: 20, late: true })
})
test.each([3, 5])('a day is over after its last story, with %i of them', (stories) => {
  let g = newGame()
  for (let i = 0; i < stories; i++) { expect(g.phase).toBe('ready'); g = next(dig({ ...begin(g, NOW), order: RIGHT }), stories) }
  expect(g.phase).toBe('out'); expect(score(g)).toBe(stories * 100); expect(g.results).toHaveLength(stories); expect(isGame(g)).toBe(true)
  expect(begin(g, NOW)).toBe(g); expect(next(g, stories)).toBe(g)
})
test('the next story only opens after this one is dug', () => {
  const g = begin(newGame(), NOW)
  expect(next(g, 5)).toBe(g)
  const on = next(dig(g), 5)
  expect(on).toMatchObject({ phase: 'ready', index: 1, solid: [], knocked: false, helped: false }); expect(on.ends).toBeUndefined()
})
test('a saved game is checked before it is used', () => {
  const g = dig(begin(newGame(), NOW))
  for (const good of [newGame(), begin(newGame(), NOW), g, next(g, 5)]) expect(isGame(JSON.parse(JSON.stringify(good)))).toBe(true)
  for (const bad of [null, [], {}, { ...g, results: [] }, { ...g, index: 5 }, { ...g, phase: 'asking' }, { ...g, results: [{ order: RIGHT, points: 1000 }] }, { ...begin(newGame(), NOW), order: [0, 0, 1, 2, 3, 4] }, { ...begin(newGame(), NOW), ends: 'soon' }, { ...begin(newGame(), NOW), ends: undefined }]) expect(isGame(bad)).toBe(false)
  expect(isGame({ ...g, results: [{ order: [1, 0, 2, 3, 4, 5], points: 100 }] })).toBe(false) // points that don't fit the cards
})
