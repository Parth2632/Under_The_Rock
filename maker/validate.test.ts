import type { Day, Step, Story } from './facts'
import { validateDay } from './validate'

const THINGS = ['kite', 'cooler', 'scooter', 'mango', 'drum', 'ladder']
/** A made-up story that passes every check. Tests change one part of it. */
const makeStory = (n = 0): Story => ({
  id: `story-${n + 1}`, age: 'This week', question: `How did the ${THINGS[n]} get lost?`, about: `A lost ${THINGS[n]}`, sources: [{ title: `Test source ${n + 1}`, url: `https://site${n + 1}.example/page` }],
  steps: THINGS.map((thing, i) => ({ card: `Story ${n + 1}: Asha drops a ${thing} in the river`, link: i ? 'so' : '', when: `Day ${i + 1}`, note: `Splash number ${i + 1}.`, quote: `the ${thing} fell in the river`, from: 0 })),
})
const makeDay = (date = '2026-12-29', stories = 3): Day => ({ date, stories: Array.from({ length: stories }, (_, i) => makeStory(i)) })

const broken = (change: (d: Day) => void) => { const d = makeDay(); change(d); return validateDay(d) }
const step = (change: Partial<Step>) => broken((d) => { Object.assign(d.stories[1].steps[2], change) })

test('a good day has no problems', () => expect(validateDay(makeDay())).toEqual([]))
test.each([null, 5, 'day', [], {}, { date: '2026-12-29' }, { date: '2026-12-29', stories: 'x' }, { questions: [] }])('refuses something that is not a day: %j', (v) => {
  expect(validateDay(v).length).toBeGreaterThan(0)
})
test('needs a real date, one to five stories and six steps', () => {
  expect(broken((d) => { d.date = '2026-13-01' })[0]).toMatch(/date/)
  for (const n of [0, 6]) expect(validateDay(makeDay('2026-12-29', n))[0]).toMatch(/1 to 5 stories/)
  for (const n of [1, 5]) expect(validateDay({ ...makeDay('2026-12-29', n), found: true })).toEqual([])
  expect(validateDay({ ...makeDay(), found: 'yes' })[0]).toMatch(/found/)
  expect(broken((d) => { d.stories[0].steps.pop() })[0]).toMatch(/6 steps/)
})
test('a card must fit on a phone', () => expect(step({ card: 'a'.repeat(82) })[0]).toMatch(/letters/))
test.each(['He opens the gate for Asha', 'The dog finds her drum', 'The dog follows them home', 'It falls in the river', 'Then this happens to Asha'])('a card that needs another card to make sense is refused: %s', (card) => {
  expect(step({ card })[0]).toMatch(/clear alone/)
})
test('"her" is clear when the card names the person first', () => {
  expect(step({ card: 'Asha finds her drum' })).toEqual([])
  expect(step({ card: 'Asha finds them at the river' })[0]).toMatch(/clear alone/)
})
test('two cards that say the same thing are refused', () => {
  expect(broken((d) => { d.stories[0].steps[1].card = d.stories[0].steps[4].card.toUpperCase() })[0]).toMatch(/same/)
})
test('news may name a party or a politician, but never a slogan, a symbol or praise', () => {
  for (const change of [{ card: 'Asha meets Shri Modi at the river' }, { note: 'Vote BJP.' }]) expect(step(change)[0]).toMatch(/politic/)
  expect(broken((d) => { d.stories[2].question = 'How did Viksit Bharat lose the drum?' })[0]).toMatch(/politic/)
  expect(step({ note: 'The BJP and the Congress both voted for the bill.' })).toEqual([])
})
test('only the first card has no link word', () => {
  expect(step({ link: '' })[0]).toMatch(/link/)
  expect(broken((d) => { d.stories[0].steps[0].link = 'so' })[0]).toMatch(/link/)
})
test('every story links to a real https page', () => {
  for (const url of ['http://site.example/a', 'javascript:alert(1)', 'https://user:pass@site.example/', 'https://localhost/x', '//site.example', 5]) {
    expect(broken((d) => { d.stories[0].sources[0].url = url as string })[0], String(url)).toMatch(/source/)
  }
  expect(broken((d) => { d.stories[0].sources = [] })[0]).toMatch(/source/)
})
test('a quote points at a source that is there', () => expect(step({ from: 3 })[0]).toMatch(/quote/))
test('unknown fields are refused, so nothing hidden travels in a day file', () => {
  expect(broken((d) => { Object.assign(d.stories[0], { answer: 'x' }) })[0]).toMatch(/unknown/)
  expect(step({ extra: 1 } as Partial<Step>)[0]).toMatch(/unknown/)
})
test('story ids are different', () => expect(broken((d) => { d.stories[1].id = d.stories[0].id })[0]).toMatch(/id/))

describe('a rumour is never told as a fact', () => {
  const rumour = (question: string, card: string, unproven = true) => broken((d) => { const s = d.stories[0]; Object.assign(s, { question }, unproven && { unproven: true }); s.steps[1].card = card }).join()
  test('it says so in the question and on a card', () => expect(rumour('How did people claim that a rock hid aliens?', 'A rumour says aliens sleep under the rock')).toBe(''))
  test.each([['How did aliens get under a rock?', 'A rumour says aliens sleep under the rock'], ['How did people claim that a rock hid aliens?', 'Aliens sleep under the rock']])('refused: %s / %s', (q, c) => expect(rumour(q, c)).toMatch(/not proved/))
  test('soft words are not enough', () => expect(rumour('How did people claim that a rock hid aliens?', 'Aliens reportedly claimed the rock in Pune')).toMatch(/soft word/))
  test('and an unmarked rumour is found', () => expect(rumour('How did a rock hide a drum?', 'A rumour says aliens sleep under the rock', false)).toMatch(/must be marked/))
})
test('a domain is one we know', () => {
  expect(broken((d) => { d.stories[0].domain = 'sport' })).toEqual([])
  expect(broken((d) => { d.stories[0].domain = 'gossip' as 'sport' })[0]).toMatch(/domain/)
})
test('a careful story is marked with true, or not at all', () => {
  expect(broken((d) => { d.stories[0].careful = true; d.stories[1].important = true })).toEqual([])
  expect(broken((d) => { d.stories[0].careful = 'yes' as unknown as true })[0]).toMatch(/careful/)
})
test('a premise is short', () => {
  expect(broken((d) => { d.stories[0].premise = 'A kite is a toy that flies in the wind.' })).toEqual([])
  expect(broken((d) => { d.stories[0].premise = 'a'.repeat(111) })[0]).toMatch(/premise/)
})
