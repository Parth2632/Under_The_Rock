import { begin, isSpot, perform, atOnce, where, type Clock } from './act'
import { readShape, squares } from './shapes'
import type { Beat, Snap } from './types'

const phone = { left: 60, right: 60 }, snap: Snap = { place: 'field', people: [{ id: 'me', x: 0 }] }
const after = async (scene: Beat[], from = snap) => { const s = begin(from, phone); await perform(s, scene, atOnce(() => phone)); return s }

describe('moves', () => {
  test('someone walks in from off the screen and stands on the ground', async () => {
    const seen: number[] = [], s = begin(snap, phone)
    const clock: Clock = { ...atOnce(() => phone), move: async (_, how) => { for (const u of [0, 0.5, 1]) { how(u); seen.push(s.people[1].x) } } }
    await perform(s, [{ do: 'enter', who: 'water', from: 'left', x: 'left' }], clock)
    expect(seen).toEqual([-82, -56, -30])
    expect(s.people[1]).toMatchObject({ who: 'water', pose: 'stand', face: 1, y: 0, hop: 0 })
  })
  test('a hop ends on the ground', async () => {
    const s = begin(snap, phone), high: number[] = []
    await perform(s, [{ do: 'hop', who: 'me' }], { ...atOnce(() => phone), move: async (_, how) => { for (const u of [0, 0.5, 1]) { how(u); high.push(Math.round(s.people[0].hop)) } } })
    expect(high).toEqual([0, 5, 0])
    expect(s.people[0].hop).toBe(0)
  })
  test('things together both happen, and repeats repeat', async () => {
    const said: string[] = [], s = begin(snap, phone)
    await perform(s, [{ times: 2, beats: [{ together: [{ do: 'say', line: 'a' }, { inTurn: [{ do: 'say', line: 'b' }] }] }] }], { ...atOnce(() => phone), say: (l) => said.push(l) })
    expect(said).toEqual(['a', 'b', 'a', 'b'])
  })
  test('a thing flies in an arc and lands where it should', async () => {
    const s = await after([{ do: 'put', id: 'p', art: 'phone', x: 0, y: -30 }, { do: 'glide', what: 'p', x: 20, y: 0, ms: 500, high: 14 }])
    expect(s.things[0].x).toBe(20)
    expect(s.things[0].y).toBeCloseTo(0)
  })
  test('it says who is missing instead of breaking', async () => {
    await expect(after([{ do: 'walk', who: 'ghost', x: 0 }])).rejects.toThrow('"ghost" is not in the scene')
    await expect(after([{ do: 'switch', what: 'lamp', on: true }])).rejects.toThrow('"lamp" is not in the scene')
    await expect(after([{ do: 'appear', id: 'me', x: 9 }])).rejects.toThrow('"me" is already in the scene')
  })
})

test('places have names, and wide ones leave a narrow screen', () => {
  expect(where('left+6', phone)).toBe(-24)
  expect(where('wide-right', phone)).toBe(82)
  expect(where('wide-right', { left: 200, right: 200 })).toBe(82)
  expect(where('wide-left', phone)).toBe(-82)
  expect(where('wide-left', { left: 200, right: 200 })).toBe(-86)
  expect(['left', 'left+6', -20].every(isSpot)).toBe(true)
  expect(['leftish', 'left+', 999, null].some(isSpot)).toBe(false)
})

test('shapes are read strictly and drawn at the height asked for', () => {
  expect(readShape('rect 1 2 3 4 #ffffff')).toEqual({ kind: 'rect', n: [1, 2, 3, 4], color: '#ffffff' })
  expect(['rect 1 2 3 #ffffff', 'rect 1 2 3 4 red', 'star 1 2 3 4 #ffffff', 'rect 1 2 3 999 #ffffff', 'toString 1 #ffffff'].map(readShape)).toEqual([null, null, null, null, null])
  const box = squares(['rect 10 10 10 10 #ff0000'], 20)
  expect([box.w, box.h]).toEqual([20, 20])
  expect(new Set(box.at)).toEqual(new Set(['#ff0000']))
})
