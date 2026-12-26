// @vitest-environment node
import { makeDay } from '../day/fixture'
import { clockText, newGame, play, score, type Action } from './game'

const q = makeDay().questions[0]
const right = (): Action => ({ type: 'answer', text: 'petrol', judged: { kind: 'right', answer: q.accepted[0] } })
const wrong = (text: string): Action => ({ type: 'answer', text, judged: { kind: 'wrong', answer: { ...q.wrong[0], match: [text] } } })
const unlisted = (text: string): Action => ({ type: 'answer', text, judged: { kind: 'unlisted', text } })
const hint: Action = { type: 'hint' }
const skip: Action = { type: 'skip' }
const next: Action = { type: 'next' }
const run = (...actions: Action[]) => actions.reduce(play, newGame())

test('points are 100, 70, 40', () => {
  expect(score(run(right()))).toBe(100)
  expect(score(run(hint, right()))).toBe(70)
  expect(score(run(hint, hint, right()))).toBe(40)
})
test('a third hint changes nothing', () => expect(run(hint, hint, hint).paidHints).toBe(2))
test('a known-wrong answer opens a paid hint', () => expect(run(wrong('fd'))).toMatchObject({ wrongs: 1, paidHints: 1 }))
test('three different wrong answers end the question with 0', () =>
  expect(run(wrong('a'), wrong('b'), wrong('c'))).toMatchObject({ phase: 'told', results: [{ points: 0, solved: false }] }))
test('unlisted answers never cost anything', () => {
  const g = run(...'abcdefghij'.split('').map(unlisted))
  expect(g).toMatchObject({ wrongs: 0, paidHints: 0, phase: 'asking', freeHint: true })
  expect(score(play(g, right()))).toBe(100)
})
test('the free hint needs two different unlisted answers', () => {
  expect(run(unlisted('a'), unlisted('a')).freeHint).toBe(false)
  expect(run(unlisted('a'), unlisted('b')).freeHint).toBe(true)
})
test('the same wrong answer in other words counts once', () => {
  const said = (text: string): Action => ({ type: 'answer', text, judged: { kind: 'wrong', answer: q.wrong[0] } })
  expect(run(said('fd'), said('fixed deposit'))).toMatchObject({ wrongs: 1, paidHints: 1 })
})
test('the same wrong answer counts once', () => expect(run(wrong('a'), wrong('a')).wrongs).toBe(1))
test('a right answer is remembered by name', () => expect(run(right()).results).toEqual([{ points: 100, solved: true, answer: 'Petrol' }]))
test('a second right answer is ignored', () => expect(run(right(), right()).results).toHaveLength(1))
test('skip gives 0', () => expect(run(skip).results).toEqual([{ points: 0, solved: false, skipped: true }]))
test('next does nothing while asking', () => expect(run(next).index).toBe(0))
test('next clears tries and hints', () =>
  expect(run(wrong('a'), unlisted('b'), unlisted('c'), right(), next)).toMatchObject({
    phase: 'asking', index: 1, wrongs: 0, unlisted: 0, paidHints: 0, freeHint: false, tried: [],
  }))
test('next after question 7 ends the day', () => {
  const day = run(...Array.from({ length: 7 }, () => [right(), next]).flat())
  expect(day.phase).toBe('out')
  expect(score(day)).toBe(700)
})
test('ask and empty change nothing', () => {
  const g = newGame()
  expect(play(g, { type: 'answer', text: 'x', judged: { kind: 'ask', suggestions: ['y'] } })).toBe(g)
  expect(play(g, { type: 'answer', text: '', judged: { kind: 'empty' } })).toBe(g)
})

test('a skip costs 30 seconds and earns nothing; using up the tries costs no time', () => {
  const g = { ...newGame(), seconds: 12 }
  const skipped = play(g, { type: 'skip' })
  expect(skipped.seconds).toBe(42); expect(skipped.results).toEqual([{ points: 0, solved: false, skipped: true }])
  expect(play(newGame(), { type: 'skip' }).seconds).toBe(30) // before anything was typed
  expect(play(skipped, { type: 'skip' })).toBe(skipped) // a double tap costs once
  expect(play(g, { type: 'hint' }).seconds).toBe(12)
})
test('time is written in minutes and seconds', () => {
  expect([0, 9, 65, 600, 6005].map(clockText)).toEqual(['0:00', '0:09', '1:05', '10:00', '100:05'])
})
