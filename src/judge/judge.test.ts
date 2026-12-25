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
test('longest phrase wins', () => expect(judge('loan fixed deposit', q).kind).toBe('wrong'))
test('equal lengths go to the right answer', () => expect(judge('pluto venus', question(['venus'], ['pluto'])).kind).toBe('right'))
test('blank is empty', () => expect(judge(' ?! ', q).kind).toBe('empty'))
test('unlisted returns the cleaned text', () => expect(judge(' Free  Pizza! ', q)).toEqual({ kind: 'unlisted', text: 'free pizza' }))
