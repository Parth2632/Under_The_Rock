import { foldLight, readFold, slide } from './light'

const right = readFold('M110 90 130 100 110 110Z', 100, 100) // on the right side of its shard, so it slopes to the right

test('a fold that faces the torch is lit, and one that turns away is in shade', () => {
  expect(foldLight(right, { x: 200, y: 100 })).toBeGreaterThan(0.1)
  expect(foldLight(right, { x: 20, y: 100 })).toBeLessThan(-0.1)
})
test('light fades with distance, and far folds are left alone', () => {
  expect(foldLight(right, { x: 220, y: 100 })).toBeGreaterThan(foldLight(right, { x: 380, y: 100 }))
  expect(foldLight(right, { x: 900, y: 100 })).toBe(0)
})
test('shadows slide away from the torch, and never far', () => {
  const home = slide({ x: 195, y: 420 }), left = slide({ x: 60, y: 420 }), far = slide({ x: -9000, y: 9000 })
  expect(left.x).toBeGreaterThan(home.x)
  expect(slide({ x: 195, y: 600 }).y).toBeLessThan(home.y)
  expect(Math.max(Math.abs(far.x), Math.abs(far.y))).toBeLessThan(30)
})
