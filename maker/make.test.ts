// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Day } from '../src/day/types'
import { touchy } from './care'
import { run } from './cli'
import { biasOf } from './kind'
import { chooseDay, mixed, type Kept } from './shelf'
import { isTech, checkStory, isAfter, isRecent, newestDay, rung, type Draft } from './story'
import { article, isArticle, linkTo, polite, reopen, type Article } from './wiki'

const date = '2026-12-31'
const NEWS = ['Goat race', 'Mango heist', 'Kite match', 'Tuba parade', 'Snail derby'], BIG = ['Toll rule', 'Label law', 'Seat bill'], FUN = ['Pizza flight', 'Spoon museum', 'Duck mayor', 'Sofa race', 'Onion crown']
const THINGS = ['bell', 'ladder', 'drum', 'lamp', 'rope', 'cart']
const event = (title: string, i: number) => `Asha brings a ${THINGS[i]} to the ${title.toLowerCase()} in Pune`
const textOf = (title: string) => `${THINGS.map((_, i) => `${event(title, i)} during 2026.`).join(' ')} ${'The town talks about nothing else for weeks. '.repeat(40)}`
const written = (title: string) => ({ usable: 'yes', domain: 'art' as const, premise: `Asha takes part in the ${title.toLowerCase()} in Pune.`, premiseQuote: `${event(title, 0)} during 2026.`, lasting: '', unproven: 'no', age: 'This week', question: `How did the ${title.toLowerCase()} begin?`, about: `The ${title.toLowerCase()}`,
  steps: THINGS.map((t, i) => ({ card: event(title, i), link: ['', 'so', 'but', 'so', 'then', 'so'][i], when: `Part ${i + 1}`, note: `The ${t} did not ask to come.`, quote: `${event(title, i)} during 2026.` })) })
const known = Array.from({ length: 12 }, (_, i) => ({ id: `K${i}`, group: ['lie', 'too far', 'true'][i % 3], line: `Known line ${i}`, quote: `Known quote ${i}`, right: '' }))
const leans = (l: string) => (/saves them|more time/.test(l) ? 'for' : /no money for|paperwork/.test(l) ? 'against' : 'neither')
const planted = /Fat people|great leader|diabetes|was hit|from that state/

type Item = Record<string, string> & { cards: string[] }
let root: string, sent: string[], broken: string[], news: string[], big: string[]
let edit: (w: ReturnType<typeof written>, again: boolean, title: string) => unknown, blind: (right: string[], who: number) => { order: string[]; unclear: string[] }, opened: (right: string[]) => string[], unkind: (line: string) => boolean, badLine: (line: string) => boolean, asleep: boolean, helps: (line: string) => string, sided: (line: string) => boolean
/** The letters of the shuffled cards in the true order. */
const truth = (cards: string[]) => THINGS.map((t) => cards.find((c) => c.includes(` ${t} `))![0])

const web = (async (input: string) => {
  const url = decodeURIComponent(input), json = (v: unknown) => new Response(JSON.stringify(v))
  if (url.includes('top-per-country')) return json({ items: [{ articles: /2026\/1[12]\/0?[12]$|2026\/11/.test(url) ? [{ article: 'Instagram', project: 'en.wikipedia' }] : ['Instagram', 'Main_Page', 'Special:Search', 'Deaths_in_2026', 'Some_mosque', ...news.map((t) => t.replaceAll(' ', '_'))].map((article) => ({ article, project: 'en.wikipedia' })) }] })
  if (url.includes('Internet memes introduced in')) return json({ query: { categorymembers: [{ title: 'Riot meme' }] } })
  if (/in Indian law|Acts of|case law|Court of India cases|international relations|Reserve Bank|Foreign trade|Digital India|Consumer protection|ISRO/.test(url)) return json({ query: { categorymembers: [...big, 'Temple act', 'Kite party protest', 'Arrest of a man'].map((title) => ({ title })) } })
  if (url.includes('categorymembers')) return json({ query: { categorymembers: news.slice(0, 1).map((title) => ({ title })) } })
  if (url.includes('prop=links')) return json({ query: { pages: [{ links: [...FUN, 'A murder story'].map((title) => ({ title })) }] } })
  const titles = new URL(input).searchParams.get('titles')!
  if (url.includes('prop=description')) return json({ query: { pages: titles.split('|').map((title) => ({ title, description: 'a story' })) } })
  return json({ query: { pages: [{ title: titles, extract: textOf(titles) }] } })
}) as unknown as typeof fetch

const get = (async (_url: string, init: RequestInit) => {
  const { messages } = JSON.parse(String(init.body)), items = JSON.parse(messages[1].content) as Item[], rules = messages[0].content as string
  const job = rules.startsWith('writer') ? 'writer' : rules.startsWith('checker') ? 'checker' : rules.startsWith('kind') ? 'kind' : rules.startsWith('fair') ? 'fair' : rules.startsWith('You choose') ? 'picker' : rules.startsWith('You play') ? 'blind' : 'open'
  sent.push(job)
  if (broken.includes(job)) return new Response('', { status: 400 })
  const replies = items.map((i, n) => {
    if (job === 'picker') return { id: i.id, best: (i.articles as unknown as string[]) }
    if (job === 'writer') return { id: i.id, ...edit(written(i.title), 'fix' in i, i.title) as object }
    if (job === 'blind') return { id: i.id, tell: 'yes', ...blind(truth(i.cards), n) }
    if (job === 'open') return { id: i.id, order: opened(truth(i.cards)) }
    if (job === 'fair') return { id: i.id, problem: '', verdict: sided(i.line) ? 'not fine' : 'fine', helps: helps(i.line) }
    if (job === 'kind') return { id: i.id, problem: '', verdict: unkind(i.line) ? 'not fine' : 'fine' }
    const k = known.find((x) => x.line === i.line)
    const ok = asleep || (k ? k.group === 'true' : i.quote.includes(i.line) || i.line.includes(', ') || i.line.startsWith('Asha takes part')) && !badLine(i.line)
    return { id: i.id, verdict: ok ? 'full' : 'no', problem: '' }
  })
  return new Response(JSON.stringify({ usage: { total_tokens: 500 }, choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
}) as unknown as typeof fetch

const make = (day = date) => run(['make', day], root, { get, web, now: new Date('2026-12-29T08:00:00Z'), sleep: async () => {}, keys: { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'm' } })
const file = (name: string, day = date) => join(root, 'work', day, name)
const dayMade = (day = date): Day => JSON.parse(readFileSync(file('day.json', day), 'utf8')).day
const out = (day = date) => join(root, `public/days/${day}.json`)
const printed = () => vi.mocked(console.log).mock.calls.join('\n')

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  root = mkdtempSync(join(tmpdir(), 'rock-'))
  for (const d of ['public/days', 'maker', '.claude/skills/make-tomorrow']) mkdirSync(join(root, d), { recursive: true })
  for (const f of ['kind', 'writer', 'checker', 'fair', 'important']) writeFileSync(join(root, `.claude/skills/make-tomorrow/${f}.md`), f)
  writeFileSync(join(root, 'maker/answer-key.json'), JSON.stringify(known))
  sent = []; broken = []; news = NEWS; big = []; asleep = false; helps = leans; sided = (l) => /shameful|hate|deserved|historic/.test(l)
  edit = (w) => w; blind = (right) => ({ order: [right[1], right[0], ...right.slice(2)], unclear: [] }); opened = (right) => right; unkind = (l) => planted.test(l); badLine = () => false
})
afterEach(() => { vi.restoreAllMocks(); process.exitCode = 0; rmSync(root, { recursive: true, force: true }) })

test('makes three stories, news and fun, and publishes only when told to', async () => {
  await make()
  const about = dayMade().stories.map((s) => s.about)
  expect(about).toHaveLength(3)
  expect(about.filter((a) => NEWS.some((n) => a.endsWith(n.toLowerCase())))).toHaveLength(1)
  expect(existsSync(out())).toBe(false)
  await run(['publish', date], root)
  expect(JSON.parse(readFileSync(out(), 'utf8'))).toEqual(dayMade())
  expect(readFileSync(out(), 'utf8')).not.toMatch(/writer|easy|"kind"|tell/)
  await expect(make()).rejects.toThrow('already published')
})
test('sad, political, evergreen and empty pages never reach the picker', async () => {
  await make()
  expect(readFileSync(file('picks.json'), 'utf8')).not.toMatch(/murder|mosque|Main|Deaths|Instagram|Riot/i)
})
test('politics in the news is important news, never a light story', async () => {
  news = [...news, 'Pune election']
  await make()
  const picks = JSON.parse(readFileSync(file('picks.json'), 'utf8')) as { title: string; kind: string }[]
  expect(picks.filter((p) => p.title === 'Pune election').map((p) => p.kind)).toEqual(['big'])
}, 15_000)
test('a story left over goes on the shelf, and no story ever comes twice', async () => {
  await make(); await run(['publish', date], root)
  const next = '2027-01-01'
  await make(next)
  const links = [...dayMade().stories, ...dayMade(next).stories].map((s) => s.sources[0].url)
  expect(new Set(links).size).toBe(6)
})
test('a story waiting on the shelf is not written a second time', async () => {
  await make()
  const waits = (JSON.parse(readFileSync(join(root, 'work/stories.json'), 'utf8')) as Kept[]).map((k) => k.story.id)
  await run(['publish', date], root); await make('2027-01-01')
  const all = (JSON.parse(readFileSync(join(root, 'work/stories.json'), 'utf8')) as Kept[]).map((k) => k.story.id)
  expect(waits.length).toBeGreaterThan(2); expect(new Set(all).size).toBe(all.length)
})
test('one topic Parth named joins each day, after the first find, and the next day takes the next one', async () => {
  const asked = ['Penguin meme', 'Robot summit']
  writeFileSync(join(root, 'maker/topics.json'), JSON.stringify(asked.map((title) => ({ kind: 'news', title }))))
  const list = (day: string) => (JSON.parse(readFileSync(file('picks.json', day), 'utf8')) as { title: string }[]).map((p) => p.title)
  await make(); await make('2027-01-01')
  for (const day of [date, '2027-01-01']) { expect(list(day).filter((t) => asked.includes(t))).toHaveLength(1); expect(asked).toContain(list(day)[1]) }
  expect(list(date)[1]).not.toBe(list('2027-01-01')[1])
})
test('the real list of asked topics has a kind and a page name for each', () => {
  const list = JSON.parse(readFileSync('maker/topics.json', 'utf8')) as { kind: string; title: string }[]
  expect(list.every((i) => ['news', 'big', 'fun'].includes(i.kind) && i.title.trim())).toBe(true); expect(new Set(list.map((i) => i.title)).size).toBe(list.length)
})
describe('a big story comes back as a new chapter', () => {
  const told = (on: string, kind = 'Toll rule') => writeFileSync(join(root, `public/days/${on}.json`), JSON.stringify({ date: on, stories: [{ ...written(kind), id: kind.toLowerCase().replace(' ', '-'), sources: [{ title: 'w', url: linkTo(kind) }] }] }))
  /** The last `n` steps are newer than the first chapter. */
  const newer = (n: number) => (w: ReturnType<typeof written>, _again: boolean, title: string) => ({ ...w, steps: w.steps.map((s, i) => ({ ...s, note: s.card, ...(title === 'Toll rule' && i >= 6 - n && { when: 'December 2026' }) })) })
  const back = () => dayMade().stories.find((s) => s.sources[0].url === linkTo('Toll rule'))
  beforeEach(() => { big = ['Toll rule']; edit = newer(3) })
  test('when enough happened since', async () => {
    told('2026-11-10')
    await make()
    expect(back()).toMatchObject({ id: 'toll-rule-2', chapter: 2 })
    await run(['publish', date], root)
    big = []; await make('2027-01-01')
    expect(JSON.stringify(dayMade('2027-01-01'))).not.toContain('toll-rule')
  })
  test('but not when too little is new, too few days passed, or it is a backup story', async () => {
    told('2026-11-10'); edit = newer(2)
    await make(); expect(back()).toBeUndefined(); expect(printed()).toContain('players already know this story')
    told('2026-12-25'); edit = newer(3); await make('2027-01-02')
    expect(JSON.stringify(dayMade('2027-01-02'))).not.toContain('toll-rule')
  })
  test('and a funny one never does', async () => {
    big = []; told('2026-06-01', 'Duck mayor')
    await make()
    expect(JSON.stringify(dayMade())).not.toContain('duck-mayor')
  })
})
test.each<[string, boolean]>([['12 December 2026', true], ['1 to 11 December 2026', true], ['10 December 2026', false], ['December 2026', false], ['January 2027', true], ['Later', false], ['2027', false]])('"%s" is after 10 December 2026: %s', (when, right) => expect(isAfter(when, '2026-12-10')).toBe(right))
test.each<[string[], number]>([[['for', 'against', 'neither', 'neither'], 0], [['for', 'for', 'for', 'neither'], 75], [['against', 'against'], 100], [[], 0]])('the bias of %j is %i', (helps, bias) => expect(biasOf(helps)).toBe(bias))
test.each<[string, boolean]>([['March 2026', true], ['2026', true], ['November 2025', false], ['2025', false], ['Later', false], ['June 2022', false], ['By 2030', false]])('"%s" is within a year of 31 December 2026: %s', (when, right) => expect(isRecent([{ when }], '2026-12-31')).toBe(right))
test.each<[string, string, number]>([['28 December 2026', '2026-12-28', 0], ['5 December 2026', '2026-12-05', 1], ['October 2026', '2026-10-01', 2], ['March 2026', '2026-03-01', 3], ['June 2022', '2022-06-01', 4], ['By January 2030', '', 4], ['Later', '', 4]])('"%s" is %s, step %i of the ladder', (when, day, at) => { expect(newestDay([{ when }], '2026-12-31')).toBe(day); expect(rung([{ when }], '2026-12-31')).toBe(at) })
test('an old story needs a real sentence that shows it still matters', () => {
  const w = written('Goat race'), text = `${textOf('Goat race').replaceAll('2026', '2016')} The race changed how every village in Pune holds a fair.`
  const old = (lasting: string) => checkStory({ id: 'goat-race', age: '2016', question: w.question, about: w.about, sources: [{ title: 'Wikipedia: Goat race', url: linkTo('Goat race') }], steps: w.steps.map((x) => ({ ...x, quote: x.quote.replace('2026', '2016'), from: 0 })), kind: 'fun', writer: 'x', lasting } as Draft, { title: 'Goat race', url: linkTo('Goat race'), text }, undefined, date).join()
  expect(old('')).toContain('newer than a year'); expect(old('The race is loved by everyone in the world.')).toContain('newer than a year')
  expect(old('The race changed how every village in Pune holds a fair.')).toBe('')
})
test('a wide article gives only the part a topic is about', async () => {
  const page = `Brazil uses a lot of it. ${'More on Brazil. '.repeat(90)}\n${'India sells E20 petrol. '.repeat(50)}`
  const got = await article('Fuel', (async () => new Response(JSON.stringify({ query: { pages: [{ title: 'Fuel', extract: page }] } }))) as unknown as typeof fetch, Infinity, 'E20')
  expect(got?.text).toContain('India sells'); expect(got?.text).not.toContain('Brazil')
})
test('a day with no good news still gets three stories', async () => {
  news = []
  await make()
  expect(dayMade().stories.every((s) => FUN.some((f) => s.about.endsWith(f.toLowerCase())))).toBe(true)
})
describe('important news', () => {
  const plain = (w: ReturnType<typeof written>) => ({ ...w, steps: w.steps.map((s) => ({ ...s, note: s.card })) })
  beforeEach(() => { big = BIG; edit = (w, _again, title) => (BIG.includes(title) ? plain(w) : w) })
  const abouts = () => dayMade().stories.map((s) => s.about), isBig = (a: string) => BIG.some((b) => a.endsWith(b.toLowerCase()))
  test('takes one place of three, between two lighter stories', async () => {
    await make()
    expect(abouts().map(isBig)).toEqual([false, true, false])
    expect(readFileSync(file('picks.json'), 'utf8')).not.toMatch(/Temple|Arrest/)
  })
  test('a story that takes a side goes back, and is dropped when it stays that way', async () => {
    sided = (l) => /shameful|hate|deserved|historic/.test(l) || l.includes('toll rule')
    await make()
    expect(printed()).toContain('not fair to everyone'); expect(JSON.stringify(dayMade())).not.toContain('toll rule'); expect(abouts()).toHaveLength(3)
  })
  test('a fairness reader who misses the planted lines lets none of it through, and the light stories still play', async () => {
    sided = () => false
    await make()
    expect(abouts().some(isBig)).toBe(false); expect(abouts()).toHaveLength(3)
  })
  test('a story of true facts that all help one side goes back, with the reading of the bias meter', async () => {
    helps = (l) => (l.includes('toll rule') ? 'for' : leans(l))
    await make()
    expect(printed()).toContain('bias meter shows 100 of 100'); expect(JSON.stringify(dayMade())).not.toContain('toll rule'); expect(printed()).toContain('bias meter: 0 of 100')
    expect(JSON.stringify(dayMade())).not.toMatch(/bias|lasting/)
  })
  test('a reader who cannot tell the two sides apart measures nothing, so no important story gets through', async () => {
    helps = () => 'neither'
    await make()
    expect(abouts().some(isBig)).toBe(false)
  })
  test('its notes are facts, so they need proof like a card', async () => {
    edit = (w) => w // the notes are jokes, which no quote proves
    await make()
    expect(abouts().some(isBig)).toBe(false)
  })
})
test.each<[string, boolean, string | null]>([
  ['Parliament passes the seat bill', true, null], ['Parliament passes the seat bill', false, 'Parliament'], ['The chief minister speaks', true, null], ['The chief minister speaks', false, 'minister'],
  ['A mosque asks the court', true, 'mosque'], ['Police arrest a man', true, 'arrest'], ['Three die at sea', true, 'die'], ['The election is near', true, null], ['The election is near', false, 'election'], ['Congress and the BJP both vote yes', true, null], ['Congress asks for more time', false, 'Congress'],
  ['Students end a protest', true, null], ['Students end a protest', false, 'protest'],
  ['The rape case reaches the court', true, 'rape'], ['A terrorist attack in the city', true, 'terrorist'], ['A bomb is found', false, 'bomb'], ['She was molested on a bus', true, 'molested'], ['A mob lynched him', true, 'lynched'], ['Harassment at work', true, 'Harassment'],
])('"%s" (important: %s) is stopped by %s', (text, big, word) => expect(touchy(text, big)).toBe(word))
test('running again asks nothing new', async () => {
  await make(); sent = []
  await make()
  expect(sent).toEqual([])
})
test('a story every blind player gets right is too obvious, so it goes back to the writer', async () => {
  blind = (right) => ({ order: right, unclear: [] })
  await make()
  expect(existsSync(file('day.json'))).toBe(false)
  expect(printed()).toContain('too obvious')
})
test('a card two players ask about goes back, and one curious player is ignored', async () => {
  let first = true
  blind = (right, who) => ({ order: [...right].reverse(), unclear: (first || who === 0) && who < 2 ? (who === 1 && (first = false), [`${right[2]}: which drum?`]) : [] })
  await make()
  expect(printed()).toContain('Players ask: which drum? / which drum?')
  expect(dayMade().stories).toHaveLength(3)
})
test('nobody has to explain the Parliament or the Supreme Court, but an unknown person still needs a word', async () => {
  let ask = 'What is the Parliament of India?'
  blind = (right) => ({ order: [...right].reverse(), unclear: [`${right[2]}: ${ask}`] })
  await make()
  expect(printed()).not.toContain('Players ask'); expect(dayMade().stories).toHaveLength(3)
  for (ask of ['Who is Jim Portegies?', 'Which President?', 'Which court?']) {
    rmSync(join(root, 'work'), { recursive: true }); vi.mocked(console.log).mockClear()
    await make().catch(() => {})
    expect(printed()).toContain(`Players ask: ${ask}`)
  }
}, 20_000)
describe('taking turns', () => {
  const tried = () => [...printed().matchAll(/no {5}(news|big|fun): (.+)/g)].map((m) => [m[1], m[2]])
  beforeEach(() => { big = BIG; edit = (w) => ({ ...w, usable: 'no' }) }) // no article has a good story
  test('every kind gets its turn, fun first', async () => {
    await make()
    expect(tried().slice(0, 6).map(([kind]) => kind)).toEqual(['fun', 'news', 'big', 'fun', 'news', 'big'])
  })
  test('each run has its own tries, and never opens the same article twice', async () => {
    news = [...NEWS, 'Goose count', 'Lamp swap', 'Soup race', 'Hat vote', 'Drum walk']
    await make(); expect(tried()).toHaveLength(13)
    await make(); expect(tried().length).toBeGreaterThan(13)
    expect(new Set(tried().map(([, title]) => title)).size).toBe(tried().length)
  })
  test('one article about AI or technology is enough for a day, also in the next run', async () => {
    news = ['AI Summit', 'OpenAI papers', 'Goat race', 'Declaration on Artificial Intelligence']
    await make(); await make()
    expect(tried().filter(([, title]) => /AI|Artificial/.test(title))).toHaveLength(1); expect(tried().map(([, title]) => title)).toContain('Goat race')
  })
})
test.each<[string, string, boolean]>([['Your AI Slop Bores Me', '', true], ['Anthropic', '', true], ['Signal', 'messaging app', true], ['Air India', 'airline', false], ['Artemis II', 'space mission', false], ['Aishwarya Rai', 'actor', false], ['Unified Payments Interface', 'Indian payment system', false]])('is "%s" (%s) about technology: %s', (title, about, yes) => expect(isTech({ title, about })).toBe(yes))
test('when the article does not settle the order, the story is dropped', async () => {
  opened = (right) => ['?', ...right.slice(1)]
  await make()
  expect(existsSync(file('day.json'))).toBe(false)
  expect(printed()).toContain("doesn't settle it")
})
test('a line its quote does not prove never gets out', async () => {
  badLine = (l) => l.includes('goat race')
  await make()
  expect(JSON.stringify(dayMade())).not.toContain('goat race')
})
test('a checker that falls for the planted lies approves nothing', async () => {
  await make() // it passed the exam earlier
  rmSync(join(root, 'work/stories.json')); rmSync(join(root, 'work', date), { recursive: true })
  rmSync(join(root, 'work/replies'), { recursive: true }); rmSync(join(root, 'work/usage.jsonl')); asleep = true
  await make()
  expect(existsSync(file('day.json'))).toBe(false)
  expect(printed()).toContain('fell for a trap')
})
test('no checker that passes the exam means no day', async () => {
  asleep = true
  await expect(make()).rejects.toThrow('No checker passed')
})
test('a doubtful joke is swapped for its proof, and a doubtful story goes', async () => {
  unkind = (l) => planted.test(l) || l === 'The lamp did not ask to come.' || (l.includes('goat race') && l.includes('. '))
  await make()
  const text = JSON.stringify(dayMade())
  expect(text).not.toContain('The lamp did not ask'); expect(text).not.toContain('goat race')
})
test('a last reader who misses the planted jokes lets nothing through', async () => {
  unkind = () => false
  await make()
  expect(existsSync(file('day.json'))).toBe(false)
})
test('when a service stops, ready stories stay, and the next run goes on', async () => {
  broken = ['kind']
  await expect(make()).rejects.toThrow('Nobody could answer')
  broken = []
  await make()
  expect(dayMade().stories).toHaveLength(3)
})
test('a changed day is not published', async () => {
  await make()
  const saved = JSON.parse(readFileSync(file('day.json'), 'utf8')); saved.day.stories[0].question = 'How did the fox win?'
  writeFileSync(file('day.json'), JSON.stringify(saved))
  await expect(run(['publish', date], root)).rejects.toThrow('changed after its checks')
})
test('every published quote is looked for again in the article', async () => {
  await make(); await run(['publish', date], root)
  await run(['quotes', date], root, { get, web, sleep: async () => {}, keys: {} })
  expect(printed()).toContain('18 quotes found, 0 problems')
})

describe('what code checks in a story', () => {
  const from: Article = { title: 'Goat race', url: linkTo('Goat race'), text: textOf('Goat race') }
  const w = written('Goat race')
  const story = (change: (s: Draft) => void = () => {}) => {
    const s: Draft = { id: 'goat-race', age: w.age, question: w.question, about: w.about, sources: [{ title: 'Wikipedia: Goat race', url: from.url }], steps: w.steps.map((x) => ({ ...x, from: 0 })), kind: 'news', writer: 'x' }
    change(s); return checkStory(s, from).join('\n')
  }
  test('a good story has no problems', () => expect(story()).toBe(''))
  test.each<[string, (s: Draft) => void, string]>([
    ['a made-up quote', (s) => { s.steps[1].quote = 'Asha brings a big elephant to the race in Pune' }, 'not in the article'],
    ['a number from nowhere', (s) => { s.steps[1].card = 'Asha brings 45 ladders to the goat race in Pune' }, 'number 45'],
    ['no turn', (s) => { s.steps[2].link = 'so' }, 'no turn'],
    ['only a list', (s) => { for (const i of [1, 3, 4]) s.steps[i].link = 'then' }, 'joined only by "then"'],
    ['a card that leans on another', (s) => { s.steps[1].card = 'She brings a ladder to the goat race' }, 'not clear alone'],
    ['a sad word', (s) => { s.steps[1].note = 'It ended in a funeral.' }, 'funeral'],
    ['a premise nobody can prove', (s) => { s.premise = 'Pune is the oldest city.'; s.premiseQuote = 'Pune is the oldest city in the world' }, 'premise needs'],
    ['important news told as a rumour', (s) => { s.kind = 'big'; s.unproven = true }, 'never be a rumour'],
    ['a politician', (s) => { s.steps[1].note = 'Even the prime minister came.' }, 'light game'],
  ])('finds %s', (_, change, says) => expect(story(change)).toContain(says))
})

test('with two stories and nothing in the collection, no try publishes a day', async () => {
  badLine = (l) => ['tuba', 'snail', 'sofa', 'onion', 'duck', 'spoon', 'goat race', 'pizza'].some((w) => l.includes(w))
  const at = (now: string, ...last: string[]) => run(['make', date, ...last], root, { get, web, now: new Date(now), sleep: async () => {}, keys: { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'm' } })
  await at('2026-12-30T08:00:00Z'); expect(existsSync(file('day.json'))).toBe(false)
  await at('2026-12-29T13:00:00Z', 'last'); expect(existsSync(file('day.json'))).toBe(false)
  await at('2026-12-30T13:00:00Z', 'last'); expect(existsSync(file('day.json'))).toBe(false)
})

describe('filling a day from the collection', () => {
  const at = (now: string, ...last: string[]) => run(['make', date, ...last], root, { get, web, now: new Date(now), sleep: async () => {}, keys: { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'm' } })
  const old = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((n) => { const { usable: _u, premiseQuote: _p, lasting: _l, unproven: _n, ...s } = written(`Old ${n}`); return { ...s, id: `old-${n.toLowerCase()}`, sources: [{ title: n, url: `https://en.wikipedia.org/wiki/Old_${n}` }] } })
  const fresh = () => dayMade().stories.filter((s) => !s.id.startsWith('old-')).map((s) => s.id)
  const only = (...words: string[]) => { badLine = (l) => l.includes('Asha brings') && !words.some((w) => l.includes(w)) }
  beforeEach(() => writeFileSync(join(root, 'public/days/backup.json'), JSON.stringify({ date: '2000-01-01', stories: old.slice(0, 5) })))

  test('one fresh story is enough for tomorrow, it opens the day, and the rest are old ones', async () => {
    only('goat race')
    await at('2026-12-30T08:00:00Z')
    expect(dayMade().stories).toHaveLength(3); expect(fresh()).toEqual(['goat-race']); expect(dayMade().stories[0].id).toBe('goat-race')
    expect(JSON.parse(readFileSync(file('fresh.json'), 'utf8'))).toBe(1)
    await run(['publish', date], root)
    expect(readFileSync(out(), 'utf8')).not.toMatch(/writer|"kind"/)
  })
  test('with nothing fresh the first try waits, and the last try still makes a day', async () => {
    only('nothing')
    await at('2026-12-30T08:00:00Z'); expect(existsSync(file('day.json'))).toBe(false)
    await at('2026-12-30T13:00:00Z', 'last')
    expect(dayMade().stories).toHaveLength(3); expect(fresh()).toEqual([]); expect(JSON.parse(readFileSync(file('fresh.json'), 'utf8'))).toBe(0)
  })
  test('the day after tomorrow is never filled early, because a fresh story may still come', async () => {
    only('goat race')
    await at('2026-12-29T13:00:00Z', 'last'); expect(existsSync(file('day.json'))).toBe(false)
  })
  test('when no AI may check lines, the last try still makes a day from the collection', async () => {

    await run(['make', date, 'last'], root, { get, web, now: new Date('2026-12-30T13:00:00Z'), sleep: async () => {}, keys: {} })
    expect(fresh()).toEqual([]); expect(dayMade().stories).toHaveLength(3)
  })
  test('a quote check for one day leaves out stories that were checked when they first came', async () => {
    only('goat race')
    await at('2026-12-30T08:00:00Z'); await run(['publish', date], root)
    await run(['quotes', date], root, { get, web, sleep: async () => {}, keys: {} })
    expect(printed()).toContain('6 quotes found, 0 problems')
  })
})

describe('choosing a day', () => {
  const kept = (id: string, kind: Draft['kind'], since: string, tell = 0, easy = 8): Kept => ({ since, story: { id, kind, tell, easy } as Draft })
  const ids = (list: Kept[]) => chooseDay(list, '2026-12-31')?.map((s) => s.id)
  test('one funny story is always there, and fresh news comes first', () =>
    expect(ids([kept('old', 'news', '2026-12-25'), kept('new', 'news', '2026-12-31'), kept('f1', 'fun', '2026-12-31', 1), kept('f2', 'fun', '2026-12-31', 3)])).toEqual(['new', 'f2', 'old']))
  test('what happened this week comes before this month, this year and older, whatever the testers liked more', () => {
    const on = (id: string, when: string, tell: number): Kept => { const k = kept(id, 'news', '2026-12-31', tell); return { ...k, story: { ...k.story, steps: [{ when }] } as Draft } }
    expect(ids([on('old', 'June 2022', 4), on('year', 'March 2026', 4), on('week', '29 December 2026', 0), on('month', '5 December 2026', 2)])).toEqual(['week', 'month', 'year'])
  })
  describe('mixing', () => {
    const on = (id: string, kind: Draft['kind'], domain: Draft['domain'], when = '29 December 2026'): Kept => { const k = kept(id, kind, '2026-12-31'); return { ...k, story: { ...k.story, domain, steps: [{ when }] } as Draft } }
    const film = [on('film1', 'news', 'films and TV'), on('film2', 'news', 'films and TV'), on('film3', 'news', 'films and TV')], fun = on('f', 'fun', 'animals', 'June 2022')
    test('a third film waits when there is news about something else', () => {
      const got = ids([...film, on('cricket', 'news', 'sport', '5 December 2026'), fun])!
      expect(got).toContain('cricket'); expect(got).not.toContain('film2')
    })
    test('neighbours are about different things when they can be', () => {
      const day = [...film.slice(0, 2), fun, on('law1', 'big', 'law'), on('law2', 'big', 'money')].map((k) => k.story), got = mixed(day, '2026-12-31')
      expect(got).toHaveLength(5); expect(got[0].id).toBe('film1')
      got.slice(1).forEach((s, i) => { expect(s.domain).not.toBe(got[i].domain); expect(s.kind === 'big' && got[i].kind === 'big').toBe(false) })
    })
    test("yesterday's subject steps back when something as fresh is there", () =>
      expect(chooseDay([film[0], on('cricket', 'news', 'sport'), fun], '2026-12-31', 3, ['films and TV'])![0].id).toBe('cricket'))
    test('but a day is never empty for the sake of variety', () => expect(ids(film)).toHaveLength(3))
  })
  test('not enough stories means no day', () => expect(ids([kept('a', 'news', '2026-12-31'), kept('b', 'fun', '2026-12-31')])).toBeUndefined())
})

test('a short article makes no story, but still proves a quote', async () => {
  const short = (async () => new Response(JSON.stringify({ query: { pages: [{ title: 'Seat bill', extract: 'The bill failed.' }] } }))) as typeof fetch
  expect(await article('Seat bill', short)).toBeNull()
  expect((await reopen(linkTo('Seat bill'), short))?.text).toBe('The bill failed.')
})
test('links to articles are safe, and Wikimedia is asked slowly', async () => {
  expect(isArticle(linkTo('Who? "Me" & you'))).toBe(true)
  expect(isArticle('https://en.wikipedia.org.evil.com/wiki/A')).toBe(false)
  const waits: number[] = [], calm = polite((async () => new Response('{}')) as typeof fetch, async (ms) => { waits.push(ms) })
  await Promise.all([calm('https://en.wikipedia.org/a'), calm('https://en.wikipedia.org/b')])
  expect(waits[0]).toBe(0); expect(waits[1]).toBeGreaterThan(5000)
})
