import type { Category } from '../src/day/types'
import { judge } from '../src/judge/judge'
import type { Tools } from './ask'
import { checkDraft, type Draft, type SavedPage } from './gate'
import { sortAnswers, widen } from './testers'

const url = 'https://news.un.org/en/story/1', date = '2026-12-28'
const page: SavedPage = { url, posted: '2026-12-27', text: 'The plan covers 500 towns this year. The plan starts in the spring for all.' }
const from = (quote: string) => ({ title: 'UN News: New fuel plan', url, quote })
const names = ['Petrol', 'Diesel', 'Gas', 'Batteries', 'Coal', 'Steam', 'Sugar', 'Paint', 'Honey', 'Butter', 'Ink', 'Glue']
const guess = (i: number): Category => (i === 0 ? 'Common' : i < 4 ? 'Uncommon' : 'Rare')
const draft = (): Draft => ({
  id: 'world', topic: 'World', kind: 'news', style: 'smash', picture: 'coin', text: 'Name something that makes a machine go.',
  hook: { text: 'A new plan covers 500 towns.', scene: 'Pack light.', source: from('The plan covers 500 towns this year.') },
  fact: 'The plan covers 500 towns.', factSource: from('The plan covers 500 towns this year.'),
  story: [{ text: 'It covers 500 towns.', source: from('The plan covers 500 towns this year.') }, { text: 'It starts in spring.', source: from('The plan starts in the spring for all.') }],
  accepted: names.map((name, i) => ({ name, match: [name.toLowerCase()], why: `Good old ${name}.`, category: guess(i) })),
  wrong: [], writers: ['w'],
})
const check = (q: Draft) => checkDraft(q, { pages: [page], past: [], date })
const planted = ['photosynthesis homework', 'square root of nine', 'last tuesday', 'the letter q', 'tax form 16']
interface Say { spread?: { uncommon: string[]; rare: string[] }; second?: string[][]; unfit?: string[]; same?: { said: string; as: string }[]; more?: { name: string; match: string[]; why: string }[]; ways?: { answer: string; said: string[] }[] }
/** Pretend services. `said` is what each of the 12 people types. */
function setup(said: string[][], { same = [], more = [], ways = [], spread = { uncommon: [], rare: [] }, second = said, unfit = planted }: Say = {}, keys: Tools['keys'] = { GROQ_API_KEY: 'g' }) {
  const models: string[] = []
  const asked: { job: string; item: Record<string, unknown> }[] = []
  const tools: Tools = {
    last: false, saved: new Map(), keys, sleep: async () => {},
    budget: { allows: () => true, spend: () => {}, left: () => ({ tokens: 0, requests: 0 }), close: () => {} },
    get: (async (_: string, init: RequestInit) => {
      const { messages, model } = JSON.parse(String(init.body)), [item] = JSON.parse(messages[1].content), job = messages[0].content.split('\n')[0]
      const played = job === 'testers' && messages[0].content.includes('second group') ? second : said
      asked.push({ job, item })
      models.push(model)
      const reply = job === 'testers' ? { id: item.id, people: played.map((answers, i) => ({ who: `p${i}`, answers })) } : job === 'finder' ? { id: item.id, same, more } : job === 'spread' ? { id: item.id, kinds: [{ kind: 'any', ...spread }] }
        : job === 'fits' ? { id: item.id, out: item.answers.filter((a: string) => unfit.includes(a.replace(/^\d+\. /, ''))).map((a: string) => a.split('.')[0]) } : { id: item.id, ways }
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: [reply] }) } }] }))
    }) as unknown as typeof fetch,
  }
  return { asked, models, go: (q = draft()) => widen(q, { testers: 'testers', finder: 'finder', rewriter: 'rewriter', spread: 'spread', fits: 'fits' }, check, tools) }
}
const times = (n: number, ...answers: string[]) => Array.from({ length: n }, () => answers)
const byName = (q: Draft) => Object.fromEntries(q.accepted.map((a) => [a.name, a.category]))

test('the pretend question is a good one', () => expect(check(draft())).toEqual([]))
test('the category comes from how many testers thought of an answer, and the easiest comes first', async () => {
  const q = await setup([...times(8, 'diesel'), ...times(2, 'petrol'), ...times(1, 'gas'), ...times(1)]).go()
  expect(byName(q)).toMatchObject({ Diesel: 'Common', Petrol: 'Common', Gas: 'Uncommon', Coal: 'Rare' })
  expect(q.accepted.map((a) => a.name).slice(0, 3)).toEqual(['Diesel', 'Petrol', 'Gas'])
  expect(check(q)).toEqual([])
})
test('one tester saying the same thing twice counts once', async () => {
  const q = await setup([['petrol', 'petrol', 'Petrol'], ...times(5, 'coal'), ...times(6, 'ink', 'ink')]).go()
  expect(q.testers!.said).toEqual({ Petrol: 1, Coal: 5, Ink: 6 })
})
test('the best known answer is always Common and the least known always Rare, so there is something easy and something to dig for', () => {
  expect(sortAnswers(draft().accepted, { Gas: 1 }, 12)[0].category).toBe('Common')
  const all = sortAnswers(draft().accepted, Object.fromEntries(names.map((n) => [n, 12])), 12)
  expect(all.at(-1)!.category).toBe('Rare')
})
test('when nobody knew anything, the first guess at the categories stays', async () => {
  expect(byName(await setup(times(12)).go())).toEqual(byName(draft()))
})
test('testers see the news with the question, as players do, but never the answers', async () => {
  const { asked, go } = setup(times(12, 'petrol'))
  await go()
  expect(asked[0]).toEqual({ job: 'testers', item: { id: 'world', news: 'A new plan covers 500 towns. Pack light.', question: draft().text } })
})
test('a new answer gets in only when a tester typed it, never as the finder\'s own idea', async () => {
  const more = [{ name: 'Cooking oil', match: ['cooking oil'], why: 'Smells like pakoras.' }, { name: 'Sunlight', match: ['sunlight'], why: 'Free refills.' }]
  const q = await setup(times(12, 'cooking oil', 'magic'), { more }).go()
  expect(byName(q)).toMatchObject({ 'Cooking oil': 'Common' })
  expect(byName(q)).not.toHaveProperty('Sunlight')
  expect(q.testers).toMatchObject({ people: 12, added: ['Cooking oil'], missed: [] })
  expect(q.also?.Uncommon).toEqual(['magic']) // the judge found it fair, so from now on it counts
  expect(q.testers!.covered).toBeCloseTo(1 / 2)
})
test('another way to say a listed answer is added to it, but only words a tester really typed', async () => {
  const q = await setup(times(12, 'cng'), { same: [{ said: 'cng', as: 'Gas' }, { said: 'water', as: 'Gas' }, { said: 'cng', as: 'Nothing we have' }] }).go()
  expect(q.accepted.find((a) => a.name === 'Gas')).toMatchObject({ category: 'Common', match: ['gas', 'cng'] })
})
test('other ways to say an answer are tried before anyone plays, and the ones we would have refused are added', async () => {
  expect(judge('bijli ka cell', draft()).kind).not.toBe('right')
  const q = await setup(times(12, 'petrol'), { ways: [{ answer: 'Batteries', said: ['Bijli ka cell', 'batteries'] }, { answer: 'Nothing we have', said: ['x'] }] }).go()
  expect(judge('bijli ka cell', q)).toMatchObject({ kind: 'right', answer: { name: 'Batteries' } })
  expect(q.testers!.reworded).toEqual({ tried: 2, added: ['bijli ka cell (as Batteries)'] })
})
test('a rewording can never take words from another answer', async () => {
  const q = await setup(times(12, 'petrol'), { ways: [{ answer: 'Batteries', said: ['petrol'] }] }).go()
  expect(judge('petrol', q)).toMatchObject({ answer: { name: 'Petrol' } })
  expect(q.testers!.reworded.added).toEqual([])
})
test('with nothing new to look up, the finder is not asked', async () => {
  const { asked, go } = setup(times(12, 'petrol'))
  await go()
  expect(asked.map((a) => a.job)).toEqual(['testers', 'rewriter', 'spread', 'testers', 'fits'])
})
test('too few testers is no test at all: the question stays as it was, and says so', async () => {
  const q = await setup(times(3, 'gas')).go()
  expect(q).toEqual(draft())
  expect(q.testers).toBeUndefined()
})
test('testers can make an answer easier but never rarer: "nobody typed it" is weak proof from an AI', async () => { // seen live: candles for a birthday party
  const q = await setup([...times(8, 'coal'), ...times(4, 'ink')]).go()
  expect(byName(q)).toMatchObject({ Petrol: 'Common', Diesel: 'Uncommon', Coal: 'Common', Ink: 'Common', Glue: 'Rare' })
})
test('twelve people who all give the same list are one person, so nothing they said counts', async () => { // seen live: 6 different answers out of 48
  const { asked, go } = setup(times(12, 'coal', 'ink', 'glue', 'paint'))
  expect(await go()).toEqual(draft())
  expect(asked).toHaveLength(1)
})
test('the small Groq model never plays or rewords while Gemini has a key', async () => {
  const { models, go } = setup(times(12, 'petrol'), {}, { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'm' })
  await go()
  expect(models).toHaveLength(5)
  expect(models.every((m) => m.includes('gemini'))).toBe(true)
})

describe('the long list that counts but is not shown', () => {
  const said = [...times(6, 'petrol'), ...times(6, 'diesel')]
  test('right answers nobody listed count, in the category the lister gave them', async () => {
    const q = await setup(said, { spread: { uncommon: ['my wind', 'Petrol'], rare: ['solar panel'] } }).go()
    expect(q.also).toEqual({ Uncommon: ['wind'], Rare: ['solar panel'] })
    expect(judge('solar panels', q)).toMatchObject({ kind: 'right', answer: { name: 'Solar panel', category: 'Rare' } })
    expect(check(q)).toEqual([])
  })
  test('what the judge throws out is gone, from the shown answers too', async () => { // seen by Parth: "Old lady on the Moon"
    const q = await setup(said, { spread: { uncommon: ['wind', 'old lady'], rare: [] }, unfit: [...planted, 'old lady', 'Honey'] }).go()
    expect(byName(q)).toHaveProperty('Wind') // takes Honey's place, because a question needs 12 to show
    expect(judge('old lady', q).kind).not.toBe('right')
    expect(byName(q)).not.toHaveProperty('Honey')
    expect(q.testers!.dropped).toEqual(['Honey'])
  })
  test('a judge who lets nonsense through is not believed', async () => {
    const q = await setup(said, { spread: { uncommon: ['wind'], rare: [] }, unfit: ['Honey'] }).go()
    expect(q.also).toBeUndefined()
    expect(byName(q)).toHaveProperty('Honey')
  })
  test('fairness is measured on new people, before their own answers are added', async () => {
    const q = await setup(said, { second: [...times(9, 'petrol'), ...times(2, 'wind'), ...times(1, 'xyz')], unfit: [...planted, 'xyz'] }).go()
    expect(q.testers!.covered).toBeCloseTo(9 / 11) // xyz isn't a fair answer, so refusing it is right
    expect(judge('wind', q).kind).toBe('right')
  })
  test('a lister who runs out of ideas and repeats a word is cut short', async () => {
    const same = ['hill', 'path', 'mark', 'hop', 'spin', 'glow', 'dust', 'rise'].map((w) => `lunar ${w}`)
    const q = await setup(said, { spread: { uncommon: [...same, 'wind'], rare: [] } }).go()
    expect(q.also?.Uncommon).toEqual([...same.slice(0, 5), 'wind'])
  })
  test('sad words, words that are too wide and very long ones never get in', async () => {
    const q = await setup(said, { spread: { uncommon: ['death', 'fuel', 'nothing lol', 'a'.repeat(41), 'wind'], rare: [] } }).go({ ...draft(), near: [{ match: ['fuel'], hint: 'Which one?' }] })
    expect(q.also?.Uncommon).toEqual(['wind'])
  })
})
test.each([["Name something you'd do in a power cut.", true], ['Name something you wish a robot could copy.', true], ['Name something you want in a hot car.', true], ['Name something a robot could meet in a mine.', false]])('a question with no end is refused, because no list is fair to it: %s', (text, bad) => {
  const said = check({ ...draft(), text }).join()
  if (bad) expect(said).toContain('lets anything be an answer'); else expect(said).toBe('')
})
