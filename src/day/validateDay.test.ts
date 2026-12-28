// @vitest-environment node
import { everyday, makeDay } from './fixture'
import { CATEGORIES, type Day } from './types'
import { validateDay } from './validateDay'

/** Problems found after making one change to a valid day. */
function problemsAfter(change: (d: Day) => void): string {
  const d = makeDay()
  change(d)
  return validateDay(d).join('\n')
}

test('a full sourced day has no problems', () => expect(validateDay(makeDay())).toEqual([]))

test('needs 7 questions in topic order', () =>
  expect(problemsAfter((d) => d.questions.reverse())).toContain('topic order'))

test('a missing question is a problem', () =>
  expect(problemsAfter((d) => d.questions.pop())).toContain('7 questions'))

test('an accepted answer needs a source', () =>
  expect(problemsAfter((d) => { d.questions[0].accepted[0].sources = [] })).toContain('no source'))

test('a known-wrong answer needs a source', () =>
  expect(problemsAfter((d) => { d.questions[0].wrong[0].sources = [] })).toContain('no source'))

test('the fact to remember needs a source', () =>
  expect(problemsAfter((d) => { delete (d.questions[0] as Partial<Day['questions'][0]>).factSource })).toContain('fact: a source'))

test('a source needs the exact supporting line', () =>
  expect(problemsAfter((d) => { d.questions[0].accepted[0].sources![0].quote = '  ' })).toContain('quote'))

test.each(['http://site.example', 'javascript:alert(1)', 'not a link'])('rejects the source link %s', (url) =>
  expect(problemsAfter((d) => { d.questions[0].accepted[0].sources![0].url = url })).toContain('https'))

test('"Reported by 2 or more" needs 2 different sites', () =>
  expect(problemsAfter((d) => {
    const a = d.questions[0].accepted[0]
    a.proof = 'Reported by 2 or more'
    a.sources = [a.sources![0], { ...a.sources![0], url: 'https://www.site1.example/other' }]
  })).toContain('2 different sites'))

test('"Reported by 2 or more" passes with 2 sites', () =>
  expect(problemsAfter((d) => {
    const a = d.questions[0].accepted[0]
    a.proof = 'Reported by 2 or more'
    a.sources!.push({ ...a.sources![0], url: 'https://other.example' })
  })).toBe(''))

test('only known proof labels are allowed', () =>
  expect(problemsAfter((d) => { d.questions[0].accepted[0].proof = 'Reports disagree' as never })).toContain('proof label'))

test('one phrase cannot be both right and wrong', () =>
  expect(problemsAfter((d) => { d.questions[0].wrong[0].match = [' PETROL '] })).toContain('both right and wrong'))

test('a question needs an accepted answer', () =>
  expect(problemsAfter((d) => { d.questions[0].accepted = [] })).toContain('no accepted answer'))

/** A question with several right answers, each with a category. */
const open = (n: number) => (q: Day['questions'][0]) => {
  q.accepted = Array.from({ length: n }, (_, i) => ({ ...q.accepted[0], name: `Answer ${i}`, match: [`answer number ${i}`], category: CATEGORIES[i % 3] }))
}
describe('from 28 December', () => {
  const after = (change: (q: Day['questions'][0]) => void, date = '2026-12-28') => problemsAfter((d) => { d.date = date; d.questions = d.questions.map(everyday); change(d.questions[2]) })
  test('everyday answers need no proof, because they are not facts', () => expect(after(() => {})).toBe(''))
  test('every question starts with a line of news, and that line needs a source', () => {
    expect(after((q) => { delete q.hook })).toContain('question 3: no line of news to start it')
    expect(after((q) => { q.hook!.source.quote = '' })).toContain('question 3, news: a source has no quote')
    expect(after((q) => { q.hook!.text = ' ' })).toContain('question 3, news: no text')
    expect(after((q) => { q.hook!.scene = ' ' })).toContain('question 3, news: the light line is empty')
    expect(after((q) => { q.hook!.when = 'last week' })).toContain('question 3, news: the date is not like "12 November 2026"')
    expect(after((q) => { q.hook!.when = '12 November 2026' })).toBe('')
  })
  test('the list is long enough to be fair', () => expect(after((q) => { q.accepted.pop() })).toContain('needs at least 12 right answers, found 11'))
  test('every answer has a category, and there is something easy and something rare', () => {
    expect(after((q) => { delete q.accepted[1].category })).toContain('question 3, accepted 2: no category')
    expect(after((q) => { q.accepted.forEach((x) => { x.category = 'Common' }) })).toContain('question 3: no Rare answer')
    expect(after((q) => { q.accepted.forEach((x) => { x.category = 'Rare' }) })).toContain('question 3: no Common answer')
  })
  test('days already online stay as they are', () => expect(problemsAfter((d) => { d.date = '2026-12-27' })).toBe(''))
  test('without a line of news, an answer still needs its proof', () => expect(problemsAfter((d) => { delete d.questions[0].accepted[0].sources })).toContain('no source'))
})
test('a category has to be one we know, and a question has them on every answer or on none', () => {
  expect(problemsAfter((d) => { open(2)(d.questions[0]); d.questions[0].accepted[1].category = 'Epic' as never })).toContain('unknown category')
  expect(problemsAfter((d) => { open(2)(d.questions[0]); delete d.questions[0].accepted[1].category })).toContain('no category')
})
test('two right answers cannot share a phrase, or the player gets the wrong points', () =>
  expect(problemsAfter((d) => { open(2)(d.questions[0]); d.questions[0].accepted[1].match = ['Answer number 0'] })).toContain('belongs to two answers'))

const reports = () => [
  { name: 'A', url: 'https://a.example', leftOut: 'the delay' },
  { name: 'B', url: 'https://b.example', leftOut: 'the cost' },
]

test('a complete bias gap passes', () =>
  expect(problemsAfter((d) => { d.biasGap = { story: 'A bridge', reports: reports() as never } })).toBe(''))

test('a bias gap needs two reports', () =>
  expect(problemsAfter((d) => { d.biasGap = { story: 'A bridge', reports: reports().slice(1) as never } })).toContain('2 reports'))

test('bias gap links must be https', () =>
  expect(problemsAfter((d) => {
    d.biasGap = { story: 'A bridge', reports: reports() as never }
    d.biasGap.reports[0].url = 'http://a.example'
  })).toContain('bias gap: a report link'))

test.each([['<!doctype html>'], [null], [{}], [{ date: '2026-12-26', questions: [null] }]])(
  'something that is not a day is reported, not a crash: %j', (bad) => expect(validateDay(bad)).not.toEqual([]))

test('works on phones without URL.canParse', () => {
  const real = URL.canParse
  Reflect.deleteProperty(URL, 'canParse')
  try { expect(validateDay(makeDay())).toEqual([]) } finally { URL.canParse = real }
})
test('a block list must be a list of words', () =>
  expect(problemsAfter((d) => { d.questions[0].block = [''] })).toContain('block'))

test('every line of the full story needs a source', () =>
  expect(problemsAfter((d) => { d.questions[0].story[1].source.quote = '' })).toContain('story 2: a source has no quote'))
test('the full story needs at least 2 lines', () =>
  expect(problemsAfter((d) => { d.questions[0].story.pop() })).toContain('story: needs at least 2 lines'))

test('a picture has to be one we can draw', () =>
  expect(problemsAfter((d) => { d.questions[0].picture = 'dog' as never })).toContain('unknown picture'))

test('extra answers must be lists of words on an everyday question', () => {
  const after = (also: unknown) => problemsAfter((d) => { d.questions[0] = { ...everyday(d.questions[0]), also: also as never } })
  expect(after({ Uncommon: ['wind'], Rare: [] })).toBe('')
  for (const bad of [{ Common: ['x'] }, { Rare: 'x' }, { Rare: [''] }, { Rare: [5] }]) expect(after(bad)).toContain('extra answers')
  expect(problemsAfter((d) => { d.questions[0].also = { Rare: ['x'] } })).toContain('extra answers')
})
