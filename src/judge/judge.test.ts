// @vitest-environment node
import { makeDay } from '../day/fixture'
import type { Question } from '../day/types'
import { judge } from './judge'

function question(right: string[], wrong: string[]): Question {
  const q = makeDay().questions[0]
  q.accepted[0].match = right
  q.wrong[0].match = wrong
  return q
}
const q = question(['loan', 'emi', 'karz', 'petrol', 'constitution'], ['fixed deposit'])
const twoClose = question(['mars', 'mark'], ['pluto'])

test('ignores case and punctuation', () => expect(judge(' My EMI!! ', q).kind).toBe('right'))
test('accepts desi words', () => expect(judge('karz', q).kind).toBe('right'))
test('accepts Hindi script', () => expect(judge('मुझे कर्ज़', question(['कर्ज़'], ['सोना'])).kind).toBe('right'))
test('accepts a plural without comment', () => expect(judge('loans', q)).not.toHaveProperty('readAs'))
test('a plural is right', () => expect(judge('loans', q).kind).toBe('right'))
test('does not match inside a word', () => expect(judge('premier', q).kind).toBe('unlisted'))
test('fixes one clear typo and says so', () =>
  expect(judge('petrl', q)).toMatchObject({ kind: 'right', readAs: 'petrol' }))
test('allows two typos in a long word', () => expect(judge('constituton', q).kind).toBe('right'))
test('does not fix a short word', () => expect(judge('emo', q).kind).toBe('unlisted'))
test('asks when the typed word is real', () =>
  expect(judge('load', q)).toEqual({ kind: 'ask', suggestions: ['loan'] }))
test('asks when two words are equally close', () =>
  expect(judge('marx', twoClose)).toEqual({ kind: 'ask', suggestions: ['mars', 'mark'] }))
test('takes the typed word after a no', () => expect(judge('load', q, { asTyped: true }).kind).toBe('unlisted'))
test('known wrong', () => expect(judge('fixed deposit', q).kind).toBe('wrong'))
test('a right answer next to a wrong one is right', () => expect(judge('loan fixed deposit', q).kind).toBe('right'))
test('a longer wrong phrase is not read as the right word inside it', () =>
  expect(judge('vice president', question(['president'], ['vice president'])).kind).toBe('wrong'))
test('equal lengths go to the right answer', () => expect(judge('pluto venus', question(['venus'], ['pluto'])).kind).toBe('right'))
test('blank is empty', () => expect(judge(' ?! ', q).kind).toBe('empty'))
test('unlisted returns the cleaned text', () => expect(judge(' Free  Pizza! ', q)).toEqual({ kind: 'unlisted', text: 'free pizza' }))

// A true answer must never cost a try, and a reversed one must never score.
const who = question(['mp', 'mla', 'people we elected'], ['people', 'public'])
test.each(['the people', 'I think public'])('charges when the wrong answer is all they said: %s', (t) => expect(judge(t, who).kind).toBe('wrong'))
test.each(['people who won', 'not the public', 'all except people', 'public nahi'])('a wrong phrase inside a longer thought is free: %s', (t) =>
  expect(judge(t, who).kind).toBe('unlisted'))
test.each(['MPs elected by the public', 'people we elected', 'M.P.', 'm.l.a'])('right: %s', (t) => expect(judge(t, who).kind).toBe('right'))
test.each(['not a loan', "it isn't petrol", 'loan nahi', 'anything but petrol'])('a negated answer does not score: %s', (t) =>
  expect(judge(t, q).kind).toBe('unlisted'))
test('a listed phrase may contain "no"', () => expect(judge('no fishing zone', question(['no fishing zone'], ['x'])).kind).toBe('right'))
test('a blocked phrase does not score', () => {
  const b = { ...question(['inflation'], ['x']), block: ['low inflation'] }
  expect(judge('low inflation', b).kind).toBe('unlisted')
  expect(judge('inflation', b).kind).toBe('right')
})
