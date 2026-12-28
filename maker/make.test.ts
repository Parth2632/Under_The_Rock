import { PROVIDERS } from './ask'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TOPICS, type Topic } from '../src/day/types'
import { run } from './cli'
import type { Raw } from './draft'

const date = '2026-12-28'
const town = Object.fromEntries(TOPICS.map((t, i) => [t, `town ${'abcdefg'[i]}`])) as Record<Topic, string>
const sentence = (t: Topic) => `Cars in ${town[t]} run on petrol, diesel, gas and batteries every single day.`
const body = (t: Topic) => `<p>28 DEC 2026 5:00PM by PIB Delhi</p><p>${sentence(t)} The plan for ${town[t]} starts in the spring for all. It covers 500 towns near ${town[t]} this year. ${'It is a long plan with many parts. '.repeat(30)}</p>`
const rss = (url: string, title: string) => `<rss><item><title>${title}</title><link>${url}</link><pubDate>Sun, 27 Dec 2026 10:00:00 GMT</pubDate></item></rss>`
const web: Record<string, string> = {
  'https://www.pib.gov.in/allRel.aspx?reg=3&lang=1': "<a href='/PressReleasePage.aspx?PRID=1'>A new fuel plan for hills</a><a href='/PressReleasePage.aspx?PRID=2'>A second fuel plan for hills</a>",
  'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1': body('India'), 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2': body('India'),
  'https://www.rbi.org.in/pressreleases_rss.xml': rss('https://www.rbi.org.in/m1', 'New rules for wallets'), 'https://www.rbi.org.in/m1': body('Money and you'),
  'https://news.un.org/feed/subscribe/en/news/all/rss.xml': rss('https://news.un.org/w1', 'A new ocean plan'), 'https://news.un.org/w1': body('World'),
  'https://www.nasa.gov/news-release/feed/': rss('https://www.nasa.gov/s1', 'A new telescope'), 'https://www.nasa.gov/s1': body('Science and tech'),
  'https://oceanservice.noaa.gov/facts/oceanfacts-basics.html': '<a href="https://oceanservice.noaa.gov/facts/f1.html">Why is the sea salty?</a>', 'https://oceanservice.noaa.gov/facts/f1.html': body('Fun'),
  'https://www.constitutionofindia.net/read/': '<a href="https://www.constitutionofindia.net/articles/article-85/"><b>Article 85:</b> Sessions</a>', 'https://www.constitutionofindia.net/articles/article-85/': body('Politics and civics'),
  'https://www.nasa.gov/h1': body('This day in history'),
}
const history = JSON.stringify([{ title: 'This Week in NASA History: A Launch &#8211; Dec. 28, 1968', url: 'https://www.nasa.gov/h1' }])
const known = Array.from({ length: 12 }, (_, i) => ({ id: `K${i}`, group: ['lie', 'too far', 'true'][i % 3], line: `Known line ${i}`, quote: `Known quote ${i}`, right: '' }))

let typed: (person: number, question: string) => string[], ways: { answer: string; said: string[] }[]
const fuels = ['Petrol', 'Diesel', 'Gas', 'Batteries', 'Coal', 'Steam', 'Sugar', 'Paint', 'Honey', 'Butter', 'Ink', 'Glue']
let root: string, sent: string[], traps: 'caught' | 'missed', badLine: (line: string) => boolean, down: string[], stop: string, fields: (t: Topic, n: number) => Partial<Raw>, wrote: Record<string, number>, models: string[], service: (job: string, model: string, items: { id: string; topic?: string; title?: string }[]) => Response | undefined
const raw = (t: Topic, id: string, n: number, more = true): Raw => ({
  id, hook: `A new plan starts in ${town[t]}.`, scene: '', hookQuote: `The plan for ${town[t]} starts in the spring for all.`, text: `What do cars in ${town[t]} drink?`, picture: 'coin',
  fact: `It covers 500 towns near ${town[t]}.`, factQuote: `It covers 500 towns near ${town[t]} this year.`,
  story: [{ text: `Cars in ${town[t]} use petrol.`, quote: sentence(t) }, { text: `It starts in spring in ${town[t]}.`, quote: `The plan for ${town[t]} starts in the spring for all.` }],
  accepted: fuels.map((name, n) => ({ name, match: [name.toLowerCase()], why: `${name} for ${town[t]}.`, category: n ? 'Rare' as const : 'Common' as const })), near: [], ...(more ? fields(t, n) : {}),
})
const get = (async (url: string, init?: RequestInit) => {
  if (!init?.body) {
    if (url.includes('wp-json')) return new Response(down.includes('history') ? '[]' : history)
    const html = web[url]
    return html && !down.includes(url) ? Object.defineProperty(new Response(html), 'url', { value: url }) : new Response('', { status: 404 })
  }
  const { messages, model } = JSON.parse(String(init.body)), items = JSON.parse(messages[1].content)
  if (messages[0].content.startsWith('Each item is one game question')) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: items.map((i: { id: string }) => ({ id: i.id, verdict: 'good' })) }) } }] }))
  const job = ['kind', 'writer', 'checker', 'player', 'testers', 'finder', 'rewriter', 'spread', 'fits'].find((j) => messages[0].content.startsWith(j)) ?? 'picker'
  sent.push(job); models.push(`${job} ${model}`)
  if (stop === job) return new Response('', { status: 400 })
  const forced = service(job, model, items)
  if (forced) return forced
  const verdict = (i: { line: string }) => {
    const k = known.find((x) => x.line === i.line)
    if (traps === 'missed') return 'full'
    if (k) return k.group === 'true' ? 'full' : 'no'
    const lie = existsSync(join(root, 'work', date, 'key.json')) && Object.values(JSON.parse(readFileSync(join(root, 'work', date, 'key.json'), 'utf8')).key as Record<string, { line: string; trap: string }>).some((x) => x.line === i.line && x.trap)
    return lie || badLine(i.line) ? 'no' : 'full'
  }
  const replies = items.map((i: Record<string, string>) => {
    if (job === 'picker') return { id: i.id, best: ['1', '2'] }
    if (job === 'writer') { wrote[i.topic] = (wrote[i.topic] ?? 0) + 1; return raw(i.topic as Topic, i.id, wrote[i.topic]) }
    if (job === 'testers') return { id: i.id, people: Array.from({ length: 12 }, (_, n) => ({ who: `p${n}`, answers: typed(n, i.question) })) }
    if (job === 'kind') return { id: i.id, problem: '', verdict: unkind(i.line) ? 'not fine' : 'fine' }
    if (job === 'finder') return { id: i.id, same: [], more: [] }
    if (job === 'spread') return { id: i.id, kinds: [] }
    if (job === 'fits') return { id: i.id, out: (i.answers as unknown as string[]).filter((a) => !fuels.some((f) => a.endsWith(` ${f}`)) && !a.endsWith(' chai')).map((a) => a.split('.')[0]) }
    if (job === 'checker') return { id: i.id, verdict: verdict(i as unknown as { line: string }), problem: '' }
    return { id: i.id, ways }
  })
  return new Response(JSON.stringify({ usage: { total_tokens: 1000 }, choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
}) as unknown as typeof fetch
const withKeys = (keys: Record<string, string>, command = 'make') => run([command, date], root, { get, sleep: async () => {}, keys })
const make = () => withKeys({ GROQ_API_KEY: 'g' })
const file = (n: string) => join(root, 'work', date, n)
const printed = () => vi.mocked(console.log).mock.calls.join('\n')

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  root = mkdtempSync(join(tmpdir(), 'rock-'))
  for (const d of ['public/days', 'maker', '.claude/skills/make-tomorrow']) mkdirSync(join(root, d), { recursive: true })
  for (const f of ['kind', 'writer', 'checker', 'player', 'testers', 'finder', 'rewriter', 'spread', 'fits']) writeFileSync(join(root, `.claude/skills/make-tomorrow/${f}.md`), f)
  writeFileSync(join(root, 'maker/answer-key.json'), JSON.stringify(known))
  typed = (n) => (n < 11 ? ['diesel'] : ['petrol', 'chai']); ways = []
  sent = []; traps = 'caught'; badLine = () => false; down = []; stop = ''; fields = () => ({}); wrote = {}; models = []; service = () => undefined
})
afterEach(() => { vi.restoreAllMocks(); process.exitCode = 0; rmSync(root, { recursive: true, force: true }) })

test('make stops at the review and never writes to public/days', async () => {
  await make()
  expect(readFileSync(file('review.md'), 'utf8')).toContain('What do cars in town a drink?')
  expect(existsSync(join(root, `public/days/${date}.json`))).toBe(false)
  expect(printed()).toContain('Nothing is published')
})
const planted = /Fat people|great leader|diabetes|was hit|from that state/
let unkind = (line: string) => planted.test(line)
const kind = () => withKeys({ GROQ_API_KEY: 'g' }, 'kind')
const dayMade = () => JSON.parse(readFileSync(file('day.json'), 'utf8')).day

test('the last reader cuts a doubtful joke, and the day can still be published', async () => {
  unkind = (line) => planted.test(line) || line === 'Diesel for town a.'
  await make(); await kind()
  expect(JSON.stringify(dayMade())).not.toContain('Diesel for town a.')
  expect(JSON.stringify(dayMade())).toContain('Diesel for town b.')
  expect(readFileSync(file('review.md'), 'utf8')).toContain('Diesel for town a.')
  await run(['publish', date], root)
  expect(existsSync(join(root, `public/days/${date}.json`))).toBe(true)
})
test('a doubtful question leaves no day to publish, and its topic gets a new story next time', async () => {
  unkind = (line) => planted.test(line) || line.includes('What do cars in town a drink?')
  await make(); await kind()
  expect(existsSync(file('day.json'))).toBe(false)
  expect(JSON.parse(readFileSync(file('empty.json'), 'utf8'))).toHaveLength(1)
})
test('a last reader who misses the planted jokes leaves no day to publish', async () => {
  unkind = () => false
  await make()
  await expect(kind()).rejects.toThrow('planted')
  expect(existsSync(file('day.json'))).toBe(false)
})
test('running make again asks nothing new', async () => {
  await make(); sent = []
  await make()
  expect(sent).toEqual([])
})
test('make names the empty topics when it can\'t fill all 7, and picks up a topic that appears later', async () => {
  down = ['history']
  await make()
  expect(printed()).toContain('No good question yet for: This day in history')
  expect(existsSync(file('review.md'))).toBe(false)
  down = []; sent = []
  await make()
  expect(sent.filter((j) => j === 'writer')).toHaveLength(1)
  expect(existsSync(file('review.md'))).toBe(true)
})
test('running make again continues where it stopped', async () => {
  stop = 'rewriter'
  await expect(make()).rejects.toThrow('Nobody could answer')
  stop = ''; sent = []
  await make()
  for (const job of ['writer', 'picker']) expect(sent).not.toContain(job)
  expect(existsSync(file('review.md'))).toBe(true)
})
test('a line the checker rejects goes back to the writer, and the fixed line passes', async () => {
  fields = (t, n) => (t === 'World' && n === 1 ? { fact: 'It covers 500 towns, the most ever.' } : {})
  badLine = (l) => l.includes('most ever')
  await make()
  expect(wrote.World).toBe(2)
  expect(readFileSync(file('review.md'), 'utf8')).not.toContain('most ever')
})
test('a question whose list misses most of what testers type is replaced by another story', async () => {
  fields = (t, n) => (t === 'India' && n === 1 ? { text: 'What do people in town b drink?' } : {})
  typed = (_, q) => (q.includes('people') ? ['chai'] : ['petrol'])
  await make()
  const india = JSON.parse(readFileSync(file('drafts.json'), 'utf8')).find((d: { topic: string }) => d.topic === 'India')
  expect(india.hook.source.url).toContain('PRID=2')
  expect(existsSync(file('review.md'))).toBe(true)
})
test('an everyday question is never sent to the blind player, because the testers played it', async () => {
  await make()
  expect(sent).not.toContain('player')
})
test('a checker that fails the test with known answers never checks a day', async () => {
  traps = 'missed'
  await expect(make()).rejects.toThrow('No checker passed')
  expect(existsSync(file('settled.json'))).toBe(false)
})
describe('a pass that is kept in the project', () => {
  const file = (name: string) => join(root, name, 'trusted.json')
  test('a new computer does not take the same test again, and a pass for older instructions is worth nothing', async () => {
    await run(['trial', 'groq'], root, { get, sleep: async () => {}, keys: { GROQ_API_KEY: 'g' } })
    writeFileSync(file('maker'), readFileSync(file('work'), 'utf8'))
    rmSync(join(root, 'work'), { recursive: true })
    traps = 'caught'; sent = []
    await make()
    expect(existsSync(file('work'))).toBe(false)
    writeFileSync(join(root, '.claude/skills/make-tomorrow/checker.md'), 'checker, changed')
    rmSync(join(root, 'work'), { recursive: true })
    await make()
    expect(existsSync(file('work'))).toBe(true)
  })
  test('a failed test on this computer beats the kept pass', async () => {
    await run(['trial', 'groq'], root, { get, sleep: async () => {}, keys: { GROQ_API_KEY: 'g' } })
    writeFileSync(file('maker'), readFileSync(file('work'), 'utf8'))
    rmSync(join(root, 'work'), { recursive: true })
    traps = 'missed'
    await run(['trial', 'groq'], root, { get, sleep: async () => {}, keys: { GROQ_API_KEY: 'g' } })
    await expect(make()).rejects.toThrow('No checker passed')
  })
})
test('older big news is used on a dull day, says when it happened, and stays out of the way of news in the papers', async () => {
  const link = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=9'
  web[link] = body('India').replace('28 DEC 2026', '12 NOV 2026')
  mkdirSync(join(root, 'work'), { recursive: true })
  writeFileSync(join(root, 'work/shelf.json'), JSON.stringify([{ topic: 'India', title: 'Lighthouse repairs finish', url: link, posted: '2026-12-10', first: '2026-12-10', seen: ['2026-12-10', '2026-12-11'] }]))
  down = ['https://www.pib.gov.in/PressReleasePage.aspx?PRID=1', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2']
  await make()
  const india = JSON.parse(readFileSync(file('drafts.json'), 'utf8')).find((q: { topic: string }) => q.topic === 'India')
  expect(india).toMatchObject({ kind: 'big', hook: { when: '12 November 2026', source: { url: link } } })
  delete web[link]
})
test('drafts written by hand are never overwritten', async () => {
  mkdirSync(join(root, 'work', date), { recursive: true })
  writeFileSync(file('drafts.json'), '[{"id":"mine"}]')
  await expect(make()).rejects.toThrow('by hand')
  expect(readFileSync(file('drafts.json'), 'utf8')).toBe('[{"id":"mine"}]')
  expect(sent).toEqual([])
})
test('a published day is left alone', async () => {
  writeFileSync(join(root, `public/days/${date}.json`), '{"date":"x","questions":[]}')
  await expect(make()).rejects.toThrow('already published')
})
test('the review shows every phrase that counts as right', async () => {
  fields = (t) => ({ accepted: raw(t, 'x', 0, false).accepted.map((a, i) => (i ? a : { ...a, match: ['petrol', 'motor fuel'] })) })
  await make()
  expect(readFileSync(file('review.md'), 'utf8')).toContain('motor fuel')
})

const both = { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'm' }
const cutOff = () => new Response('{"error":{"code":"json_validate_failed"}}', { status: 400 })
const busy = () => new Response('', { status: 429, headers: { 'retry-after': '3000' } })
test('a yes from a checker that failed the test never counts in make', async () => {
  let groqGone = false
  // Gemini says yes to everything in the test, then behaves inside the packet.
  service = (job, model, items) => {
    if (groqGone && model.includes('120b')) return busy()
    if (job === 'checker' && model.includes('gemini') && items.some((i) => i.id.startsWith('K'))) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: items.map((i) => ({ id: i.id, verdict: 'full', problem: '' })) }) } }] }))
    if (model.includes('120b') && job === 'checker' && !items.some((i) => i.id.startsWith('K'))) { groqGone = true; return busy() }
  }
  await expect(withKeys(both)).rejects.toThrow('Nobody could answer')
  await withKeys(both, 'ask')
  await expect(withKeys(both)).rejects.toThrow('Nobody could answer')
  expect(existsSync(file('review.md'))).toBe(false)
})
test('the model that wrote a question never checks it', async () => {
  const [, gemini] = PROVIDERS, real = gemini.dayRequests
  gemini.dayRequests = 200 // its real 20 would stop this day first, which is not what is tested here
  try { await expect(withKeys({ GEMINI_API_KEY: 'm' })).rejects.toThrow('also wrote') } finally { gemini.dayRequests = real }
  expect(existsSync(file('settled.json'))).toBe(false)
})
test('falling for a trap twice does not block the date for good', async () => {
  let tricked = true
  service = (job, _, items) => (tricked && job === 'checker' && !items.some((i) => i.id.startsWith('K')) ? new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: items.map((i) => ({ id: i.id, verdict: 'full', problem: '' })) }) } }] })) : undefined)
  await expect(make()).rejects.toThrow('fell for a trap twice')
  tricked = false
  await make()
  expect(existsSync(file('review.md'))).toBe(true)
})
test('a rejected line sent back unchanged gives way to the next story', async () => {
  fields = (t, n) => (t === 'India' && n < 3 ? { fact: 'It covers 500 towns, the most ever.' } : {})
  badLine = (l) => l.includes('most ever')
  await make()
  expect(JSON.parse(readFileSync(file('drafts.json'), 'utf8')).find((d: { topic: string }) => d.topic === 'India').hook.source.url).toContain('PRID=2')
})
test('a topic whose stories all failed gets new stories next time', async () => {
  fields = (t) => (t === 'World' ? { factQuote: 'this is nowhere on the page' } : {})
  await make()
  expect(printed()).toContain('No good question yet for: World')
  fields = () => ({})
  web['https://news.un.org/w2'] = body('World').replace('It is a long', 'It is a very long')
  const feed = 'https://news.un.org/feed/subscribe/en/news/all/rss.xml', before = web[feed]
  web[feed] = rss('https://news.un.org/w1', 'A new ocean plan').replace('</rss>', '') + rss('https://news.un.org/w2', 'Another ocean plan').replace('<rss>', '')
  await make()
  web[feed] = before
  expect(existsSync(file('review.md'))).toBe(true)
  expect(readFileSync(file('review.md'), 'utf8')).toContain('news.un.org/w2')
})
test('one story the writer cannot answer does not stop the day', async () => {
  service = (job, _, items) => (job === 'writer' && items[0].title === 'A new fuel plan for hills' ? cutOff() : undefined)
  await make()
  expect(existsSync(file('review.md'))).toBe(true)
})
test('the review shows what nobody checked, who did the work, the proof, the picture and the answers that do not count', async () => {
  await make()
  const review = readFileSync(file('review.md'), 'utf8')
  for (const part of ['NOT CHECKED', 'diesel', 'chai', 'Picture: coin', sentence('Fun'), 'NOAA: Why is the sea salty?', 'Written by qwen', 'gpt-oss-120b']) expect(review).toContain(part)
})
test('news without a date is never sent to the writer', async () => {
  const url = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1', before = web[url]
  web[url] = before.replace('28 DEC 2026 5:00PM by PIB Delhi', '')
  await make()
  web[url] = before
  expect(wrote.India).toBe(1)
  expect(existsSync(file('review.md'))).toBe(true)
})
test('currents marks big stories, and its own headlines are never saved or sent to an AI', async () => {
  const bodies: string[] = []
  const spy = (async (link: string, init?: RequestInit) => {
    if (init?.body) bodies.push(String(init.body))
    return link.includes('currentsapi') ? new Response(JSON.stringify({ news: [{ title: 'Paper says fuel plan reaches hills' }] })) : get(link, init)
  }) as unknown as typeof fetch
  await run(['make', date], root, { get: spy, sleep: async () => {}, keys: { ...both, CURRENTS_API_KEY: 'c' } })
  const pool = readFileSync(join(root, 'work', date, 'pool.json'), 'utf8')
  expect((JSON.parse(pool) as { title: string; big?: boolean }[]).filter((c) => c.big).map((c) => c.title)).toEqual(['A new fuel plan for hills', 'A second fuel plan for hills'])
  expect(pool + bodies.join()).not.toContain('Paper says')
})
test('currents being down never stops a day', async () => {
  const broken = (async (link: string, init?: RequestInit) => (link.includes('currentsapi') ? new Response('', { status: 429 }) : get(link, init))) as unknown as typeof fetch
  await run(['make', date], root, { get: broken, sleep: async () => {}, keys: { ...both, CURRENTS_API_KEY: 'c' } })
  expect(existsSync(join(root, 'work', date, 'review.md'))).toBe(true)
})

test('testers play every question before the review, and their answers set the categories', async () => {
  await make()
  const drafts = JSON.parse(readFileSync(file('drafts.json'), 'utf8')) as { accepted: { name: string; category: string }[] }[]
  for (const d of drafts) expect(d.accepted.map((a) => `${a.name} ${a.category}`)).toEqual(['Diesel Common', 'Petrol Common', ...fuels.slice(2).map((f) => `${f} Rare`)])
  const review = readFileSync(file('review.md'), 'utf8'), day = readFileSync(file('day.json'), 'utf8')
  for (const part of ['**Diesel** (Common, 11 of 12 testers)', 'Counts too, but not shown, NOT CHECKED by a person: chai']) expect(review).toContain(part)
  expect(day).not.toContain('testers')
})
test('other words for an answer are tried before the day opens, and the review names the ones we would have refused', async () => {
  ways = [{ answer: 'Coal', said: ['kala patthar', 'coal'] }]
  await make()
  expect(readFileSync(file('day.json'), 'utf8')).toContain('kala patthar')
  expect(readFileSync(file('review.md'), 'utf8')).toContain('kala patthar (as Coal)')
})
test('testers that send nothing usable do not stop the day, and the review says so', async () => {
  service = (job) => (job === 'testers' ? cutOff() : undefined)
  await make()
  expect(readFileSync(file('review.md'), 'utf8')).toContain('NO TESTERS PLAYED THIS')
})
