import type { Chosen } from './chose'
import { hill, othersIn, place } from './graph'

const day = (right: number[]): Chosen => ({ date: '2027-01-05', players: right.reduce((a, b) => a + b, 0), chose: [], right }), me = (right: number) => ({ right, of: 10 })
const many = [0, 1, 3, 6, 14, 22, 31, 27, 15, 7, 2]
test('no hill and no percentage until twenty others have played', () => {
  const twenty = [0, 0, 0, 0, 0, 10, 0, 10, 0, 0, 0]
  expect(hill(day(twenty), me(7))).toBeNull(); expect(place(day(twenty), me(7))).toEqual({ kind: 'count', beat: 10, others: 19 })
  twenty[5]++
  expect(hill(day(twenty), me(7))).toHaveLength(22); expect(place(day(twenty), me(7))).toEqual({ kind: 'share', percent: 55 })
})
test('the hill is highest where most players are, and real players make its shape', () => {
  const h = hill(day(many), me(7))!, top = h.indexOf(1)
  expect(Math.floor(top / 2)).toBe(6); expect(h.every((n) => n >= 0 && n <= 1)).toBe(true); expect(h[0]).toBeLessThan(0.1)
  expect(hill(day([30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), me(0))!.indexOf(1)).toBeLessThan(2) // nothing is lost at the edge
})
test('I am never counted as one of the others', () => {
  expect(othersIn(day(many), me(7))).toBe(127); expect(place(day([0, 0, 1]), me(2))).toEqual({ kind: 'alone' })
  expect(othersIn(day([0, 3]), me(2))).toBe(3) // an older page sent my play without a score
  for (const none of [null, undefined, { date: 'x', players: 4, chose: [] }]) expect(place(none, me(3))).toEqual({ kind: 'alone' })
})
test('someone in the lower half hears the usual score, not that they did worse', () => {
  expect(place(day(many), me(2))).toEqual({ kind: 'usual', score: 6 })
  expect(place(day([3, 1]), me(1))).toEqual({ kind: 'best', others: 3 })
  expect(place(day([1, 4]), me(0))).toEqual({ kind: 'count', beat: 0, others: 4 })
})
