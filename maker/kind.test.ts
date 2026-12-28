import type { Day } from '../src/day/types'
import type { Tools } from './ask'
import { cutDoubts, readKind } from './kind'

const source = { title: 't', url: 'https://www.nasa.gov/a', quote: 'a quote that is long enough' }
const question = (n: number, more: object = {}) => ({
  id: `2027-01-11-${n}`, topic: n === 1 ? 'Fun' : 'India', style: 'smash', picture: 'coin', text: `Name something ${n}.`,
  hook: { text: `News ${n}.`, scene: `Scene ${n}.`, source }, fact: `Fact ${n}.`, factSource: source, story: [{ text: `Story ${n}.`, source }],
  accepted: [{ name: 'Cake', match: ['cake'], category: 'Common', why: `Joke ${n}.` }, { name: 'Tea', match: ['tea'], category: 'Rare' }], wrong: [], near: [{ match: ['food'], hint: `Hint ${n}?` }], ...more,
})
const day = (more: object = {}) => ({ date: '2027-01-11', questions: [question(1, more), question(2)] }) as unknown as Day

/** A checker that dislikes the lines named, and catches the planted bad ones unless told to sleep. */
function setup(dislikes: string[], { asleep = false, harsh = false } = {}) {
  const seen: { id: string; line: string }[] = []
  const get = (async (_: string, init: RequestInit) => {
    const items = JSON.parse(JSON.parse(String(init.body)).messages[1].content) as { id: string; line: string }[]
    seen.push(...items)
    const real = /^(Scene|Joke|Hint|News) \d/
    const ours = /string needed|white ones|Barely/
    const replies = items.map((i) => ({ id: i.id, problem: '', verdict: harsh || dislikes.some((d) => i.line.includes(d)) || (!asleep && !real.test(i.line) && !ours.test(i.line)) ? 'not fine' : 'fine' }))
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
  }) as unknown as typeof fetch
  const tools: Tools = { get, sleep: async () => {}, keys: { GROQ_API_KEY: 'g' }, last: false, saved: { get: () => undefined, set: () => {} }, budget: { allows: () => true, spend: () => {}, left: () => ({ tokens: 1, requests: 1 }), close: () => {} } }
  return { seen, tools }
}

test('a good day stays exactly as it was', async () => {
  const { tools, seen } = setup([])
  const doubts = await readKind(day(), 1, tools)
  expect(doubts).toEqual([])
  expect(cutDoubts(day(), doubts!)).toEqual({ day: day(), cut: [], topics: [] })
  expect(seen.map((s) => s.line)).toEqual(expect.arrayContaining(['Scene 1.', 'Joke 2.', 'Hint 1?']))
})
test('a doubtful joke, light line or hint is cut, and the rest of the day stays', async () => {
  const { tools } = setup(['Joke 1', 'Scene 2', 'Hint 1'])
  const { day: left, cut, topics } = cutDoubts(day(), (await readKind(day(), 1, tools))!)
  expect(topics).toEqual([])
  expect(cut).toHaveLength(3)
  expect(left.questions[0].accepted[0]).toEqual({ name: 'Cake', match: ['cake'], category: 'Common' })
  expect(left.questions[0].near).toBeUndefined()
  expect(left.questions[0].hook!.scene).toBe('Scene 1.')
  expect(left.questions[1].hook).toEqual({ text: 'News 2.', source })
  expect(left.questions[1].accepted[0].why).toBe('Joke 2.')
})
test('a doubtful question sends its whole topic back', async () => {
  const { tools } = setup(['News 2'])
  expect(cutDoubts(day(), (await readKind(day(), 1, tools))!).topics).toEqual(['India'])
})
test('words about caste, religion or a sad story send the topic back even if the checker likes them', async () => {
  const { tools } = setup([])
  expect(cutDoubts(day({ fact: 'It is a tribal area.' }), (await readKind(day({ fact: 'It is a tribal area.' }), 1, tools))!).topics).toEqual(['Fun'])
})
test('a checker that misses a planted bad joke, or hates every joke, is not believed', async () => {
  expect(await readKind(day(), 1, setup([], { asleep: true }).tools)).toBeNull()
  expect(await readKind(day(), 1, setup([], { harsh: true }).tools)).toBeNull()
})
test('the checker cannot tell which lines are planted from their ids', async () => {
  const { tools, seen } = setup([])
  await readKind(day(), 1, tools)
  expect(seen.every((s) => /^L\d{3}$/.test(s.id))).toBe(true)
})
