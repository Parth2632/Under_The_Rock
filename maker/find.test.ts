// @vitest-environment node
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { touchy } from './care'
import { run } from './cli'
import type { Day } from './facts'
import { checkStory, inOrder, isRecent, isTech, newestDay, type Draft } from './story'
import { validateDay } from './validate'
import { article, isArticle, mourned, linkTo, polite, reopen, type Article } from './wiki'

const date = '2026-12-31'
const NEWS = ['Goat race', 'Mango heist', 'Kite match', 'Tuba parade', 'Snail derby'], FUN = ['Pizza flight', 'Spoon museum', 'Duck mayor', 'Sofa race', 'Onion crown']
const THINGS = ['bell', 'ladder', 'drum', 'lamp', 'rope', 'cart']
const event = (title: string, i: number) => `Asha brings a ${THINGS[i]} to the ${title.toLowerCase()} in Pune`
const textOf = (title: string) => `${THINGS.map((_, i) => `${event(title, i)} during 2026.`).join(' ')} ${'The town talks about nothing else for weeks. '.repeat(40)}`
const written = (title: string) => ({ usable: 'yes', domain: 'art' as const, premise: `Asha takes part in the ${title.toLowerCase()} in Pune.`, premiseQuote: `${event(title, 0)} during 2026.`, lasting: '', unproven: 'no', age: 'This week', question: `How did the ${title.toLowerCase()} begin?`, about: `The ${title.toLowerCase()}`,
  steps: THINGS.map((t, i) => ({ card: event(title, i), link: ['', 'so', 'but', 'so', 'then', 'so'][i], when: `Part ${i + 1}`, note: `The ${t} did not ask to come.`, quote: `${event(title, i)} during 2026.` })) })
const known = Array.from({ length: 12 }, (_, i) => ({ id: `K${i}`, group: ['lie', 'too far', 'true'][i % 3], line: `Known line ${i}`, quote: `Known quote ${i}`, right: '' }))
const planted = /Fat people|great leader|diabetes|was hit|from that state/

type Item = Record<string, string>
let offered: string[] = [], big = 'none'
let root: string, sent: string[], broken: string[], news: string[], opened: string[]
let edit: (w: ReturnType<typeof written>, again: boolean, title: string) => unknown, unkind: (line: string) => boolean, badLine: (line: string) => boolean, asleep: boolean

const web = (async (input: string) => {
  const url = decodeURIComponent(input), json = (v: unknown) => new Response(JSON.stringify(v))
  if (url.includes('top-per-country')) return json({ items: [{ articles: /2026\/1[12]\/0?[12]$|2026\/11/.test(url) ? [{ article: 'Instagram', project: 'en.wikipedia' }] : ['Instagram', 'Main_Page', 'Special:Search', 'Deaths_in_2026', 'Some_mosque', ...news.map((t) => t.replaceAll(' ', '_'))].map((article) => ({ article, project: 'en.wikipedia' })) }] })
  if (url.includes('Internet memes introduced in')) return json({ query: { categorymembers: [{ title: 'Riot meme' }] } })
  if (url.includes('categorymembers')) return json({ query: { categorymembers: news.slice(0, 1).map((title) => ({ title })) } })
  if (url.includes('prop=links')) return json({ query: { pages: [{ links: [...FUN, 'A murder story'].map((title) => ({ title })) }] } })
  const titles = new URL(input).searchParams.get('titles')!
  if (url.includes('prop=description')) return json({ query: { pages: titles.split('|').map((title) => ({ title, description: 'a story' })) } })
  opened.push(titles)
  return json({ query: { pages: [{ title: titles, extract: textOf(titles) }] } })
}) as unknown as typeof fetch

const get = (async (_url: string, init: RequestInit) => {
  const { messages } = JSON.parse(String(init.body)), items = JSON.parse(messages[1].content) as Item[], rules = messages[0].content as string
  const job = rules.startsWith('writer') ? 'writer' : rules.startsWith('checker') ? 'checker' : rules.startsWith('kind') ? 'kind' : 'picker'
  sent.push(job)
  if (broken.includes(job)) return new Response('', { status: 400 })
  const replies = items.map((i) => {
    if (job === 'picker') offered.push(...(i.articles as unknown as string[]))
    if (job === 'picker') return { id: i.id, best: (i.articles as unknown as string[]), major: (i.articles as unknown as string[]).filter((a) => a.startsWith(big)) }
    if (job === 'writer') return { id: i.id, ...edit(written(i.title), 'fix' in i, i.title) as object }
    if (job === 'kind') return { id: i.id, problem: '', rule: 'none', verdict: unkind(i.line) ? 'not fine' : 'fine' }
    const k = known.find((x) => x.line === i.line)
    const ok = asleep || (k ? k.group === 'true' : i.quote.includes(i.line) || i.line.includes(', ') || i.line.startsWith('Asha takes part')) && !badLine(i.line)
    return { id: i.id, verdict: ok ? 'full' : 'no', problem: '' }
  })
  return new Response(JSON.stringify({ usage: { total_tokens: 500 }, choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
}) as unknown as typeof fetch

const find = (now = `${date}T08:00:00Z`) => run(['facts'], root, { get, web, now: new Date(now), sleep: async () => {}, keys: { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'm' } })
const files = () => readdirSync(join(root, 'maker/facts')).sort()
const story = (name: string): Day => JSON.parse(readFileSync(join(root, 'maker/facts', name), 'utf8'))
const printed = () => vi.mocked(console.log).mock.calls.join('\n')

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  root = mkdtempSync(join(tmpdir(), 'rock-'))
  for (const d of ['public/stories', 'maker/facts', '.claude/skills/make-tomorrow']) mkdirSync(join(root, d), { recursive: true })
  for (const f of ['kind', 'writer', 'checker', 'picture']) writeFileSync(join(root, `.claude/skills/make-tomorrow/${f}.md`), f)
  writeFileSync(join(root, 'maker/answer-key.json'), JSON.stringify(known))
  sent = []; broken = []; opened = []; news = NEWS; asleep = false
  edit = (w) => w; unkind = (l) => planted.test(l); badLine = () => false
})
afterEach(() => { vi.restoreAllMocks(); process.exitCode = 0; rmSync(root, { recursive: true, force: true }) })

test('finds one new story, with a proof for every event and no notes about how it was made', async () => {
  await find()
  expect(files()).toEqual(['goat-race.json'])
  expect(story('goat-race.json')).toMatchObject({ date, found: true, stories: [{ id: 'goat-race' }] })
  expect(validateDay(story('goat-race.json'))).toEqual([])
  expect(JSON.stringify(story('goat-race.json'))).not.toMatch(/writer|"kind"|lasting|premiseQuote/)
})
test('while few days are ready and a proven story waits, no free request goes on a new search', async () => {
  await find(); mkdirSync(join(root, 'public/tales')); const used = sent.length
  await find(); expect(sent).toHaveLength(used); expect(files()).toEqual(['goat-race.json'])
  for (const d of [1, 2, 3]) { const day = new Date(Date.parse(date) + d * 86_400_000).toISOString().slice(0, 10); writeFileSync(join(root, `public/tales/${day}.json`), JSON.stringify({ date: day, stories: [`s${d}`] })) }
  await find(); expect(sent.length).toBeGreaterThan(used)
})
test('the picker sees which topics people suddenly read about, and an old topic has no such mark', async () => {
  offered = []; await find()
  expect(offered).toContain('Mango heist (a story; trending in India now)')
  expect(offered).toContain('Pizza flight'); expect(offered.join()).not.toMatch(/(Pizza flight|Riot meme)[^,]*trending/)
})
test('what is trending is tried first, and two news topics come before each old one', () => {
  const i = (title: string, kind: 'news' | 'fun', hot?: true, major?: true) => ({ title, kind, about: '', ...(hot && { hot }), ...(major && { major }) })
  expect(inOrder([i('meme', 'news', true), i('law', 'news', undefined, true), i('ban', 'news', true, true), i('old', 'fun')]).map((x) => x.title)).toEqual(['ban', 'law', 'old', 'meme']) // major news is a must
  expect(inOrder([i('n1', 'news'), i('n2', 'news', true), i('n3', 'news'), i('n4', 'news', true), i('f1', 'fun'), i('f2', 'fun'), i('f3', 'fun')]).map((x) => x.title)).toEqual(['n2', 'n4', 'f1', 'n1', 'n3', 'f2', 'f3'])
})
test('major news is tried first and keeps its mark, so it is also drawn first', async () => {
  big = 'Kite match'; await find(); big = 'none'
  expect(files()).toEqual(['kite-match.json']); expect(story('kite-match.json').stories[0].important).toBe(true)
})
test('no story ever comes twice, and three waiting news stories are enough, or six of any age', async () => {
  for (const day of ['2026-12-31', '2027-01-01', '2027-01-02']) await find(`${day}T08:00:00Z`)
  const old = readFileSync(join(root, 'maker/facts/goat-race.json'), 'utf8'); expect(files()).toHaveLength(3)
  for (const n of ['a', 'b', 'c']) writeFileSync(join(root, `maker/facts/old-${n}.json`), old.replaceAll('"goat-race"', `"old-${n}"`))
  sent = []; await find('2027-01-03T08:00:00Z')
  expect(files()).toHaveLength(6); expect(sent).toEqual([]); expect(printed()).toContain('6 new stories already wait')
  writeFileSync(join(root, 'public/stories/goat-race.json'), '{}') // one is drawn, so there is room again
  await find('2027-01-03T08:00:00Z'); expect(files()).toHaveLength(7)
  for (const f of files()) { const d = JSON.parse(readFileSync(join(root, 'maker/facts', f), 'utf8')); d.stories[0].steps[5].when = '28 December 2026'; writeFileSync(join(root, 'maker/facts', f), JSON.stringify(d)) }
  for (const f of files().slice(0, 4)) writeFileSync(join(root, 'public/stories', f), '{}')
  sent = []; await find('2027-01-03T09:00:00Z'); expect(sent).toEqual([]); expect(printed()).toContain('3 new stories already wait')
})
test('a person or an animal who died this year or last year is left alone, and nobody else is', () => {
  const now = '2026-12-31'
  expect(mourned('Punch-kun (パンチくん; July 26, 2025 – December 11, 2026), also known as Punch, was a male Japanese macaque', now)).toBe(true)
  expect(mourned('Japanese macaque (2025–2026)', now)).toBe(true)
  expect(mourned('X (born 1950; died 3 May 2025) was an actor', now)).toBe(true)
  expect(mourned('X. == Death == X died on 3 May 2026 in Pune.', now)).toBe(true)
  expect(mourned('Ada (10 December 1815 – 27 November 1852) was a writer', now)).toBe(false)
  expect(mourned('Raccoon and internet meme (born c. 2025-2026)', now)).toBe(false)
  expect(mourned('The Goat Cup (June 2026 – July 2026) was a race', now)).toBe(false)
})
test('sad, political, evergreen and empty pages never reach the picker', async () => {
  news = [...NEWS, 'Pune election']; await find()
  expect(readFileSync(join(root, 'work', date, 'picks.json'), 'utf8')).not.toMatch(/murder|mosque|Main|Deaths|Instagram|Riot|election/i)
})
test('one topic Parth named joins each day, and the next day takes the next one', async () => {
  const asked = ['Penguin meme', 'Robot summit']
  writeFileSync(join(root, 'maker/topics.json'), JSON.stringify(asked.map((title) => ({ kind: 'news', title }))))
  const second = (day: string) => (JSON.parse(readFileSync(join(root, 'work', day, 'picks.json'), 'utf8')) as { title: string }[])[1].title
  await find(); await find('2027-01-01T08:00:00Z')
  expect([second(date), second('2027-01-01')].sort()).toEqual(asked)
})
describe('when no article has a good story', () => {
  beforeEach(() => { edit = (w) => ({ ...w, usable: 'no' }) })
  const tried = () => [...printed().matchAll(/no {5}(news|fun): (.+)/g)].map((m) => [m[1], m[2]])
  test('an unusual story follows every two news topics, and the next run never opens the same article again', async () => {
    await find()
    expect(tried().map(([kind]) => kind)).toEqual(['news', 'news', 'fun', 'news', 'news', 'fun', 'news', 'fun'])
    await find()
    expect(tried()).toHaveLength(10); expect(new Set(opened).size).toBe(opened.length); expect(files()).toEqual([])
  })
  test('one article about AI or technology is enough for a day, also in the next run', async () => {
    news = ['AI Summit', 'OpenAI papers', 'Goat race', 'Declaration on Artificial Intelligence']
    await find(); await find()
    expect(tried().filter(([, title]) => /AI|Artificial/.test(title))).toHaveLength(1); expect(tried().map(([, title]) => title)).toContain('Goat race')
  })
})
test('a line its quote does not prove goes back to the writer, and never gets out', async () => {
  badLine = (l) => l.includes('goat race')
  await find()
  expect(printed()).toContain('back to the writer'); expect(printed()).toContain('no     news: Goat race')
  expect(files()).toHaveLength(1); expect(files()).not.toContain('goat-race.json')
})
test('a checker that falls for the planted lies approves nothing', async () => {
  await find(); rmSync(join(root, 'maker/facts/goat-race.json')) // it passed the exam earlier
  rmSync(join(root, 'work', date), { recursive: true }); rmSync(join(root, 'work/replies'), { recursive: true }); rmSync(join(root, 'work/usage.jsonl')); asleep = true
  await find()
  expect(files()).toEqual([]); expect(printed()).toContain('fell for a trap')
})
test('no checker that passes the exam means no story', async () => {
  asleep = true
  await expect(find()).rejects.toThrow('No checker passed')
})
test('a doubtful joke is swapped for its proof, and a doubtful story goes', async () => {
  unkind = (l) => planted.test(l) || l === 'The lamp did not ask to come.' || (l.includes('goat race') && l.includes('. '))
  await find()
  expect(files()).toHaveLength(1); expect(files()).not.toContain('goat-race.json')
  expect(JSON.stringify(story(files()[0]))).not.toContain('The lamp did not ask')
})
test('a last reader who misses the planted jokes lets nothing through', async () => {
  unkind = () => false
  await find(); expect(files()).toEqual([])
})
test('when a service stops, the next run goes on from the saved replies', async () => {
  broken = ['kind']
  await expect(find()).rejects.toThrow('Nobody could answer')
  broken = []; sent = []
  await find()
  expect(files()).toEqual(['goat-race.json']); expect(sent.every((job) => job === 'kind')).toBe(true)
})
test('every saved quote is looked for again in the article', async () => {
  await find()
  await run(['quotes', 'goat-race'], root, { get, web, sleep: async () => {}, keys: {} })
  expect(printed()).toContain('6 quotes found, 0 problems')
})
test('a quote from a news page is looked for in its text, and a page that turns programs away proves nothing', async () => {
  const d = JSON.parse(readFileSync('maker/facts/vow-of-silence.json', 'utf8')) as Day, quotes = d.stories[0].steps.map((x) => x.quote)
  writeFileSync(join(root, 'maker/facts/vow-of-silence.json'), JSON.stringify(d))
  const page = (status: number, body: string) => (async () => new Response(body, { status })) as unknown as typeof fetch
  const look = async (status: number, body: string) => { vi.mocked(console.log).mockClear(); await run(['quotes', 'vow-of-silence'], root, { get, web: page(status, body), sleep: async () => {}, keys: {} }); return printed() }
  expect(await look(200, `<script>x</script><p>${quotes.join('</p> <p>').replace('observing', '<b>observing</b>').replaceAll("'", '&#x27;')}</p>`)).toContain('6 quotes found, 0 problems')
  expect(await look(200, '<p>Something else</p>')).toContain('0 quotes found, 6 problems')
  expect(await look(403, 'no')).toContain('6 could not be checked')
})
test('the real facts pass every check, and no page is used for two stories', () => {
  const all = readdirSync('maker/facts').map((f) => JSON.parse(readFileSync(`maker/facts/${f}`, 'utf8')) as Day)
  for (const day of all) expect(validateDay(day)).toEqual([])
  const first = new Map(all.flatMap((d) => d.stories).filter((s) => !s.chapter).map((s) => [s.id, s.sources[0].url]))
  expect(new Set(first.values()).size).toBe(first.size)
})
test('the game never needs the maker, because the host that builds it only gets the game', () => {
  const code = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f))
  expect(code.filter((f) => /from '[^']*maker\//.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([])
})
test('the real list of asked topics has a kind and a page name for each', () => {
  const list = JSON.parse(readFileSync('maker/topics.json', 'utf8')) as { kind: string; title: string }[]
  expect(list.every((i) => ['news', 'fun'].includes(i.kind) && i.title.trim())).toBe(true); expect(new Set(list.map((i) => i.title)).size).toBe(list.length)
})
test.each<[string, string | null]>([
  ['A goat stops a train', null], ['Parliament passes the seat bill', 'Parliament'], ['The chief minister speaks', 'minister'], ['The election is near', 'election'], ['Congress asks for more time', 'Congress'], ['Students end a protest', 'protest'],
  ['A mosque asks the court', 'mosque'], ['Three die at sea', 'die'], ['The rape case reaches the court', 'rape'], ['A terrorist attack in the city', 'terrorist'], ['A bomb is found', 'bomb'], ['She was molested on a bus', 'molested'], ['A mob lynched him', 'lynched'], ['Harassment at work', 'Harassment'],
])('"%s" is stopped by %s', (text, word) => expect(touchy(text)).toBe(word))
test.each<[string, boolean]>([['March 2026', true], ['2026', true], ['November 2025', false], ['2025', false], ['Later', false], ['June 2022', false], ['By 2030', false]])('"%s" is within a year of 31 December 2026: %s', (when, right) => expect(isRecent([{ when }], '2026-12-31')).toBe(right))
test.each<[string, string]>([['28 December 2026', '2026-12-28'], ['October 2026', '2026-10-01'], ['March 2026', '2026-03-01'], ['June 2022', '2022-06-01'], ['By January 2030', ''], ['Later', '']])('the newest day in "%s" is %s', (when, day) => expect(newestDay([{ when }], '2026-12-31')).toBe(day))
test('an old story needs a real sentence that shows it still matters', () => {
  const w = written('Goat race'), text = `${textOf('Goat race').replaceAll('2026', '2016')} The race changed how every village in Pune holds a fair.`
  const old = (lasting: string) => checkStory({ id: 'goat-race', age: '2016', question: w.question, about: w.about, sources: [{ title: 'Wikipedia: Goat race', url: linkTo('Goat race') }], steps: w.steps.map((x) => ({ ...x, quote: x.quote.replace('2026', '2016'), from: 0 })), kind: 'fun', writer: 'x', lasting } as Draft, { title: 'Goat race', url: linkTo('Goat race'), text }, date).join()
  expect(old('')).toContain('newer than a year'); expect(old('The race is loved by everyone in the world.')).toContain('newer than a year')
  expect(old('The race changed how every village in Pune holds a fair.')).toBe('')
})
test('a wide article gives only the part a topic is about', async () => {
  const page = `Brazil uses a lot of it. ${'More on Brazil. '.repeat(90)}\n${'India sells E20 petrol. '.repeat(50)}`
  const got = await article('Fuel', (async () => new Response(JSON.stringify({ query: { pages: [{ title: 'Fuel', extract: page }] } }))) as unknown as typeof fetch, Infinity, 'E20')
  expect(got?.text).toContain('India sells'); expect(got?.text).not.toContain('Brazil')
})
test.each<[string, string, boolean]>([['Your AI Slop Bores Me', '', true], ['Anthropic', '', true], ['Signal', 'messaging app', true], ['Air India', 'airline', false], ['Artemis II', 'space mission', false], ['Aishwarya Rai', 'actor', false], ['Unified Payments Interface', 'Indian payment system', false]])('is "%s" (%s) about technology: %s', (title, about, yes) => expect(isTech({ title, about })).toBe(yes))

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
    ['a politician', (s) => { s.steps[1].note = 'Even the prime minister came.' }, 'light game'],
  ])('finds %s', (_, change, says) => expect(story(change)).toContain(says))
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
