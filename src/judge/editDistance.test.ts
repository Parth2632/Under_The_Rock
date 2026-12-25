// @vitest-environment node
import { editDistance } from './editDistance'

test.each([
  ['petrl', 'petrol', 1],
  ['petrol', 'petrol', 0],
  ['', 'abc', 3],
  ['kitten', 'sitting', 3],
  ['loan', 'lone', 2],
])('%s to %s is %i, both ways', (a, b, n) => {
  expect(editDistance(a, b)).toBe(n)
  expect(editDistance(b, a)).toBe(n)
})
