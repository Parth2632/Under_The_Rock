// @vitest-environment node
import { makeDay } from '../day/fixture'
import type { Category } from '../day/types'
import { categories, newGame, play, score, SECONDS, secondsLeft, type Action } from './game'

const q = makeDay().questions[0]
const NOW = 1_800_000_000_000
const right = (category?: Category): Action => ({ type: 'answer', judged: { kind: 'right', answer: { ...q.accepted[0], category } } })
const wrong: Action = { type: 'answer', judged: { kind: 'wrong', answer: q.wrong[0] } }
const unlisted: Action = { type: 'answer', judged: { kind: 'unlisted', text: 'a' } }
const start: Action = { type: 'start', now: NOW }
const skip: Action = { type: 'skip' }
const next: Action = { type: 'next' }
const late: Action = { type: 'timeout', now: NOW + SECONDS * 1000 }
const run = (...actions: Action[]) => actions.reduce(play, newGame())

test('a rarer answer earns more, and one without a category earns 100', () => {
  expect((['Common', 'Uncommon', 'Rare', undefined] as const).map((c) => score(run(right(c))))).toEqual([40, 70, 100, 100])
})
test('a right answer is remembered by name and category', () =>
  expect(run(right('Rare')).results).toEqual([{ points: 100, solved: true, answer: 'Petrol', category: 'Rare' }]))
test.each([['wrong', wrong], ['not listed', unlisted]])('one answer ends the question: %s', (_, answer) =>
  expect(run(start, answer)).toMatchObject({ phase: 'told', results: [{ points: 0, solved: false }] }))
test('a second answer is ignored', () => expect(run(wrong, right()).results).toEqual([{ points: 0, solved: false }]))
test('skip gives 0', () => expect(run(skip).results).toEqual([{ points: 0, solved: false, skipped: true }]))
test('"did you mean" and an empty box change nothing', () => {
  const g = run(start)
  expect(play(g, { type: 'answer', judged: { kind: 'ask', suggestions: ['y'] } })).toBe(g)
  expect(play(g, { type: 'answer', judged: { kind: 'empty' } })).toBe(g)
})

test('a question gets 30 seconds, once', () => {
  const g = run(start)
  expect(secondsLeft(g, NOW)).toBe(30)
  expect(play(g, { type: 'start', now: NOW + 20_000 })).toBe(g) // starting again gives nothing back
  expect(secondsLeft(g, NOW + 20_000)).toBe(10)
  expect(secondsLeft(g, NOW + 99_000)).toBe(0)
})
test('a device clock that was moved back never gives more than 30 seconds', () =>
  expect(secondsLeft(run(start), NOW - 3_600_000)).toBe(30))
test('the question ends when the time is up, not before', () => {
  const g = run(start)
  expect(play(g, { type: 'timeout', now: NOW + 29_999 })).toBe(g)
  expect(play(g, late).results).toEqual([{ points: 0, solved: false, late: true }])
  expect(run(late).results).toEqual([]) // it never started
  expect(run(start, right(), late).results).toHaveLength(1)
})
test('next opens a fresh question whose time has not started', () => {
  const g = run(start, right(), next)
  expect(g).toMatchObject({ phase: 'asking', index: 1 }); expect(g.ends).toBeUndefined()
  expect(run(next).index).toBe(0) // and does nothing while asking
})
test('next after question 7 ends the day', () => {
  const day = run(...Array.from({ length: 7 }, () => [right(), next]).flat())
  expect(day.phase).toBe('out')
  expect(score(day)).toBe(700)
})
test('categories are counted, rarest first', () => {
  const g = run(right('Common'), next, right('Rare'), next, right('Common'), next, skip)
  expect(categories(g)).toEqual([['Rare', 1], ['Common', 2]])
  expect(categories(run(right()))).toEqual([])
})
