import type { Tools } from './ask'
import { checkDraft, type Draft, type SavedPage } from './gate'
import { dropAnswers, sortAnswers, widen } from './testers'

const url = 'https://news.un.org/en/story/1', date = '2026-12-28'
const line = 'Cars in the town run on petrol, diesel, gas, batteries and used cooking oil every day.'
const page: SavedPage = { url, posted: '2026-12-27', text: `${line} The plan covers 500 towns this year. The plan starts in the spring for all.` }
const from = (quote: string) => ({ title: 'UN News: New fuel plan', url, quote })
const names = ['Petrol', 'Diesel', 'Gas', 'Batteries']
const draft = (): Draft => ({
  id: 'world', topic: 'World', kind: 'news', style: 'smash', picture: 'coin', text: 'Name one thing that makes cars in the town go.',
  fact: 'The plan covers 500 towns.', factSource: from('The plan covers 500 towns this year.'),
  story: [{ text: 'It covers 500 towns.', source: from('The plan covers 500 towns this year.') }, { text: 'It starts in spring.', source: from('The plan starts in the spring for all.') }],
  accepted: names.map((name) => ({ name, match: [name.toLowerCase()], why: `Good old ${name}.`, proof: 'Official record', sources: [from(line)], category: 'Rare' })),
  wrong: [], jokes: [], writers: ['w'],
})
const check = (q: Draft) => checkDraft(q, { pages: [page], past: [], date })
type Found = { same?: { said: string; as: string }[]; more?: { name: string; match: string[]; why: string; quote: string }[] }
/** Pretend services. `said` is what each of the 12 people types. */
function setup(said: string[][], found: Found = {}) {
  const asked: { job: string; item: Record<string, unknown> }[] = []
  const tools: Tools = {
    last: false, saved: new Map(), keys: { GROQ_API_KEY: 'g' }, sleep: async () => {},
    budget: { allows: () => true, spend: () => {}, left: () => ({ tokens: 0, requests: 0 }), close: () => {} },
    get: (async (_: string, init: RequestInit) => {
      const { messages } = JSON.parse(String(init.body)), [item] = JSON.parse(messages[1].content), job = messages[0].content.split('\n')[0]
      asked.push({ job, item })
      const reply = job === 'testers' ? { id: item.id, people: said.map((answers, i) => ({ who: `p${i}`, answers })) } : { id: item.id, same: found.same ?? [], more: found.more ?? [] }
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: [reply] }) } }] }))
    }) as unknown as typeof fetch,
  }
  return { asked, go: (q = draft()) => widen(q, page, { testers: 'testers', finder: 'finder' }, check, tools) }
}
const times = (n: number, ...answers: string[]) => Array.from({ length: n }, () => answers)
const byName = (q: Draft) => Object.fromEntries(q.accepted.map((a) => [a.name, a.category]))

test('the category comes from how many testers thought of an answer, and the easiest comes first', async () => {
  const q = await setup([...times(8, 'diesel'), ...times(2, 'petrol'), ...times(1, 'gas'), ...times(1)]).go()
  expect(byName(q)).toEqual({ Diesel: 'Common', Petrol: 'Uncommon', Gas: 'Rare', Batteries: 'Rare' })
  expect(q.accepted.map((a) => a.name)).toEqual(['Diesel', 'Petrol', 'Gas', 'Batteries'])
  expect(check(q)).toEqual([])
})
test('one tester saying the same thing twice counts once', async () => {
  const q = await setup([['petrol', 'petrol', 'Petrol'], ...times(5, 'gas'), ...times(6)]).go()
  expect(byName(q)).toMatchObject({ Gas: 'Common', Petrol: 'Rare' })
})
test('the best known answer is always Common, even when few testers knew any', () => {
  expect(sortAnswers(draft().accepted, { Gas: 1 }, 12).map((a) => [a.name, a.category])[0]).toEqual(['Gas', 'Common'])
})
test('when nobody knew anything, the first guess at the categories stays', async () => {
  expect(byName(await setup(times(12)).go())).toEqual({ Petrol: 'Rare', Diesel: 'Rare', Gas: 'Rare', Batteries: 'Rare' })
})
test('testers never see the page or the answers', async () => {
  const { asked, go } = setup(times(12, 'petrol'))
  await go()
  expect(asked[0]).toEqual({ job: 'testers', item: { id: 'world', question: draft().text } })
})
test('a new answer needs a quote that is really on the page', async () => {
  const more = [{ name: 'Cooking oil', match: ['cooking oil'], why: 'Smells like pakoras.', quote: 'used cooking oil every day' }, { name: 'Sunlight', match: ['sunlight'], why: 'Free refills.', quote: 'cars there run on sunlight every day' }]
  const q = await setup(times(12, 'petrol', 'cooking oil', 'sunlight'), { more }).go()
  expect(byName(q)).toMatchObject({ 'Cooking oil': 'Common' })
  expect(byName(q)).not.toHaveProperty('Sunlight')
  expect(q.testers).toMatchObject({ people: 12, added: ['Cooking oil'], unproved: ['sunlight'] })
  expect(q.accepted.find((a) => a.name === 'Cooking oil')!.sources[0].url).toBe(url)
})
test('another way to say a listed answer is added to it, but only words a tester really typed', async () => {
  const q = await setup(times(12, 'cng'), { same: [{ said: 'cng', as: 'Gas' }, { said: 'water', as: 'Gas' }, { said: 'cng', as: 'Nothing we have' }] }).go()
  expect(q.accepted.find((a) => a.name === 'Gas')).toMatchObject({ category: 'Common', match: ['gas', 'cng'] })
})
test('with nothing new to look up, no second request is paid for', async () => {
  const { asked, go } = setup(times(12, 'petrol'))
  await go()
  expect(asked).toHaveLength(1)
})
test('too few testers is no test at all: the question stays as it was, and says so', async () => {
  const q = await setup(times(3, 'gas')).go()
  expect(q).toEqual(draft())
  expect(q.testers).toBeUndefined()
})
test('an answer the checker rejects is dropped while four are left, and the easiest left becomes Common', () => {
  const q: Draft = { ...draft(), testers: { people: 12, said: { Petrol: 9, Diesel: 2 }, added: [], unproved: [] } }
  q.accepted.push({ ...q.accepted[0], name: 'Oil', match: ['oil'] })
  expect(byName(dropAnswers(q, ['Petrol'], 4)!)).toEqual({ Diesel: 'Common', Gas: 'Rare', Batteries: 'Rare', Oil: 'Rare' })
  expect(dropAnswers(q, ['Petrol', 'Diesel'], 4)).toBeNull()
})
test('a real quote about something else proves nothing: it has to mention the answer', async () => { // seen live: "Helium-3", with a quote about hydrogen
  const more = [{ name: 'Electricity', match: ['electricity', 'bijli'], why: 'Shocking.', quote: 'The plan covers 500 towns this year' }]
  expect(byName(await setup(times(12, 'electricity'), { more }).go())).not.toHaveProperty('Electricity')
})
