// @vitest-environment node
import { makeDay } from '../src/day/fixture'
import { isDull, keep, LISTS, parseFeed, parsePib } from './collect'
import { checkDraft, type Draft, type SavedPage } from './gate'
import { buildPackets, scoreSolve, scoreSupport } from './packet'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TOPICS } from '../src/day/types'
import { run } from './cli'
import { grade, passes, type Known } from './grade'
import { isOfficial, isRealPage, plain, postedOn } from './page'
import { plantLie } from './plantLie'

const url = 'https://www.pib.gov.in/x'
const pages: SavedPage[] = [{ url, posted: '2026-12-24', text: plain('The plan covers 500 towns &amp; 3 rivers. Petrol is used by 40 per cent of cars in the towns. A deposit is not a fuel at all.') }]
const past: { date: string; urls: string[]; texts: string[] }[] = []

function draft(change: (d: Draft) => void = () => {}): Draft {
  const s = (quote: string) => ({ title: 'PIB', url, quote })
  const q = makeDay().questions[0]
  const d: Draft = {
    ...q, kind: 'news', text: 'What do many cars in the towns drink?',
    fact: 'The plan covers 500 towns.', factSource: s('The plan covers 500 towns & 3 rivers.'),
    story: [{ text: 'It covers 500 towns.', source: s('The plan covers 500 towns') }, { text: '40% of cars use petrol.', source: s('Petrol is used by 40 per cent of cars') }],
    accepted: [{ ...q.accepted[0], sources: [s('Petrol is used by 40 per cent of cars')] }],
    wrong: [{ ...q.wrong[0], sources: [s('A deposit is not a fuel at all.')] }],
  }
  change(d)
  return d
}
const problems = (change?: (d: Draft) => void, p = pages, before = past) => checkDraft(draft(change), { pages: p, past: before, date: '2026-12-26' }).join('\n')

describe('pages', () => {
  test.each([['https://www.pib.gov.in/a', true], ['https://science.nasa.gov/a', true], ['https://news.un.org/a', true],
    ['http://pib.gov.in/a', false], ['https://pib.gov.in.evil.com/a', false], ['https://evilpib.org/a', false], ['https://un.org@evil.com/a', false], ['https://notgov.in/a', false], ['nonsense', false],
  ])('%s is official: %s', (u, yes) => expect(isOfficial(u)).toBe(yes))
  test('finds the posted date, not a date in the story', () => {
    expect(postedOn('Launched on 1 May 2020. Posted On: 09 DEC 2026 3:41PM by PIB Delhi')).toBe('2026-12-09')
    expect(postedOn('Date : Dec 05, 2026 Governor said')).toBe('2026-12-05')
    expect(postedOn('It opened on 5 May 2020.')).toBeNull()
  })
})

describe('pages that are not really there', () => {
  test.each(['', 'Loading please wait', 'Page Not Found: Error 404 ' + 'menu '.repeat(400)])('is refused', (t) => expect(isRealPage(t)).toBe(false))
  test('a real page is kept', () => expect(isRealPage('A story about trains. '.repeat(40))).toBe(true))
})

describe('collect', () => {
  // All seen in the first real run on 25 December 2026.
  test.each(['Vice-President participates in Pinchi Parivartan Samaroha in Bengaluru', 'Year End Review 2026- Ministry of Ayush', 'UN General Assembly appoints Catherine Pollard as Caretaker Secretary-General',
    'Union Minister inaugurates a new hall', 'Auction of State Government Securities', 'Scheme for writing books originally in Hindi - Declaration of Result'])('a notice makes no question: %s', (title) => expect(isDull(title)).toBe(true))
  test.each(['UN urges ratification of cybercrime treaty as threat grows', 'India Post lets students be a postman for a day', 'NASA\u2019s Curiosity Mars Rover Becomes Longest-Operating Surface Mission'])('news stays: %s', (title) => expect(isDull(title)).toBe(false))
  test('storms are left out, and so is a year end review with a dash', () => { expect(keep('Tropical cyclone strikes islands')).toBe(false); expect(isDull('Year-End Review 2026: Ministry of New Energy')).toBe(true) })
  test('stories from a war zone are left out', () => expect(keep("Making Christmas miracles possible in Ukraine's frontline communities")).toBe(false))
  test('nobel birthdays fill the days NASA misses, without peace winners', () => {
    const one = (name: string, date: string, category: string) => ({ knownName: { en: name }, fileName: name.toLowerCase(), birth: { date }, nobelPrizes: [{ awardYear: '1993', category: { en: category }, motivation: { en: 'for a method' } }] })
    const page = JSON.stringify({ laureates: [one('Ann', '1944-12-28', 'Physiology or Medicine'), one('Bo', '1944-12-28', 'Peace'), one('Cy', '1944-12-29', 'Chemistry'), { id: '1', orgName: { en: 'A group' }, nobelPrizes: [] }] })
    expect(LISTS.find((l) => l.name.startsWith('Nobel'))!.read(page, 12, 28)).toEqual([{ title: '28 December 1944: Ann was born, who won the 1993 Nobel Prize for Physiology or Medicine for a method', url: 'https://www.nobelprize.org/prizes/medicine/1993/ann/facts/', posted: null }])
  })
  test('history needs something that happened on this day, not a photo or a weekly report', () => {
    const titles = ['Aurora Over Finland, Dec. 28, 2010', 'Space Station Science Highlights: Week of December 28, 2009', 'This Week in NASA History: A Launch &#8211; Dec. 28, 1968', 'Dec. 28, 1976: A Lander Lands', 'This Week in NASA History: Other &#8211; Dec. 29, 1968', 'This Week in NASA History: New &#8211; Dec. 28, 2024']
    const page = JSON.stringify(titles.map((title) => ({ title, url: title })))
    expect(LISTS.find((l) => l.topic === 'This day in history')!.read(page, 12, 28).map((h) => h.title)).toEqual(['This Week in NASA History: A Launch - Dec. 28, 1968', 'Dec. 28, 1976: A Lander Lands'])
  })
  test('reads a feed, with or without CDATA', () => {
    const xml = '<item><title><![CDATA[A &amp; B]]></title><link>https://news.un.org/1</link><pubDate>Thu, 24 Dec 2026 12:00:00 +0000</pubDate></item>'
    expect(parseFeed(xml)).toEqual([{ title: 'A & B', url: 'https://news.un.org/1', posted: '2026-12-24' }])
  })
  test('reads the PIB list', () =>
    expect(parsePib("<a href='/PressReleasePage.aspx?PRID=12' target='_blank'>New trains for hills </a>")).toEqual([{ title: 'New trains for hills', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=12', posted: null }]))
  test.each(['Newborn dies from extreme cold', 'Deadly attacks in the city', 'Prime Minister shares a case study', 'Famine projected in three areas'])('leaves out "%s"', (t) => expect(keep(t)).toBe(false))
  test.each(['New trains for hill towns', 'Diesel prices change today'])('keeps "%s"', (t) => expect(keep(t)).toBe(true))
})

describe('the code checks', () => {
  test('a good draft passes', () => expect(problems()).toBe(''))
  test('a quote that is not on the page', () => expect(problems((d) => { d.story[0].source.quote = 'The plan covers 600 towns' })).toContain('quote is not on'))
  test('a quote too short to prove anything', () => expect(problems((d) => { d.story[0].source.quote = 'towns' })).toContain('too short'))
  test('a page that was never saved', () => expect(problems((d) => { d.story[0].source.url = 'https://www.pib.gov.in/other' })).toContain('not saved'))
  test('a site we did not choose', () => {
    const u = 'https://blog.example/x'
    expect(problems((d) => { d.story[0].source.url = u }, [...pages, { ...pages[0], url: u }])).toContain('not an official site')
  })
  test('a number the quote does not have', () => expect(problems((d) => { d.story[1].text = '45% of cars use petrol.' })).toContain('45'))
  test('10,000 and 10000 are the same number', () => {
    const p = [{ ...pages[0], text: pages[0].text + ' It costs Rs.10,000 crore in total.' }]
    expect(problems((d) => { d.story[0] = { text: 'It costs ₹10000 crore.', source: { title: 'x', url, quote: 'It costs Rs.10,000 crore' } } }, p)).toBe('')
  })
  test('a banned name', () => expect(problems((d) => { d.fact = 'The Prime Minister likes 500 towns.' })).toContain('political'))
  test('old news', () => expect(problems(undefined, [{ ...pages[0], posted: '2026-12-01' }])).toContain('25 days old'))
  test('news with no date', () => expect(problems(undefined, [{ ...pages[0], posted: null }])).toContain('no date'))
  test('history can be old', () => expect(problems((d) => { d.kind = 'always' }, [{ ...pages[0], posted: null }])).toBe(''))
  test('a story used in the last 30 days', () => expect(problems(undefined, pages, [{ date: '2026-12-20', urls: [url], texts: [] }])).toContain('used on 2026-12-20'))
  test('an older story can come back', () => expect(problems(undefined, pages, [{ date: '2026-11-01', urls: [url], texts: [] }])).toBe(''))
  test('the same question again', () => expect(problems(undefined, pages, [{ date: 'backup', urls: [], texts: ['What do many cars in the towns drink?'] }])).toContain('same question'))
  test('a phrase that does not reach its own answer', () => expect(problems((d) => { d.block = ['petrol'] })).toContain('"petrol"'))
  test('a free model writing or joking about a sad story', () => {
    expect(problems((d) => { d.writers = ['m']; d.jokes = ['150 years without a cyclone, then one shows up for the party.'] })).toContain('sad story')
    expect(problems((d) => { d.writers = ['m']; d.story[0].text = 'No casualties were reported.' })).toContain('sad story')
    expect(problems((d) => { d.writers = ['m'] })).not.toContain('sad story')
    expect(problems((d) => { d.jokes = ['A cyclone of paperwork.'] })).not.toContain('sad story')
  })
  test('the question gives the answer away', () => expect(problems((d) => { d.text = 'Do cars in the towns drink petrol?' })).toContain('gives away'))
  test('from 28 December a question needs a news line and twelve right answers, each with a category', () => {
    const on = (d: Draft) => checkDraft(d, { pages: [{ ...pages[0], posted: '2026-12-27' }], past, date: '2026-12-28' }).join()
    expect(on(draft())).toContain('at least 12 right answers')
    expect(on(draft((d) => { d.hook = d.story[0]; d.wrong = []; d.accepted = ['Petrol', 'Diesel', 'Gas', 'Coal', 'Steam', 'Sugar', 'Paint', 'Honey', 'Butter', 'Ink', 'Glue', 'Milk'].map((name, i) => ({ name, match: [name.toLowerCase()], category: i ? 'Rare' : 'Common' })) }))).toBe('')
  })
  test('a broken draft is reported, not a crash', () => expect(problems((d) => { delete (d as Partial<Draft>).story })).not.toBe(''))
})

describe('planted lies', () => {
  test('same seed, same lie', () => expect(plantLie('It covers 500 towns.', 7)).toEqual(plantLie('It covers 500 towns.', 7)))
  test.each([1, 2, 3, 4, 5, 6, 7, 8])('seed %i really changes the line', (seed) => {
    for (const t of ['It covers 500 towns.', 'It rose from 5.5% to 6.1% in October.', 'Rain is slightly acidic, so it eats rocks.']) {
      expect(plantLie(t, seed)!.text).not.toBe(t)
    }
  })
  test('never plants a "lie" that is still true: "whether it is" and "whether it is not" mean the same', () => {
    for (let seed = 0; seed < 50; seed++) expect(plantLie('The Speaker decides whether a bill is a Money Bill.', seed)).toBeNull()
  })
  test('a line with nothing to change gives no lie', () => expect(plantLie('Hello there', 1)).toBeNull())
})

describe('asking fresh AIs', () => {
  const made = () => buildPackets([draft()], pages, 5)
  const honest = () => { const { support, key } = made(); return support.map((s) => ({ id: s.id, verdict: key[s.id].trap ? 'no' : 'full' })) }

  test('the packet never says which lines are lies', () => {
    const { support, key } = made()
    expect(Object.values(key).filter((k) => k.trap).length).toBeGreaterThanOrEqual(1)
    expect(JSON.stringify(support)).not.toMatch(/lie|planted|true|false/i)
    expect(new Set(support.map((s) => s.id)).size).toBe(support.length)
  })
  test('an honest checker passes everything', () => expect(scoreSupport(made().key, honest())).toMatchObject({ trusted: true, failed: [] }))
  test('a checker that says yes to everything is not trusted', () =>
    expect(scoreSupport(made().key, honest().map((v) => ({ ...v, verdict: 'full' }))).trusted).toBe(false))
  test('a line with no reply fails', () => {
    const { key } = made(); const id = Object.keys(key).find((k) => !key[k].trap)!
    expect(scoreSupport(key, honest().filter((v) => v.id !== id)).failed).toHaveLength(1)
  })
  test('"partly" is a fail', () => {
    const { key } = made(); const id = Object.keys(key).find((k) => !key[k].trap)!
    expect(scoreSupport(key, honest().map((v) => (v.id === id ? { ...v, verdict: 'partly' } : v))).failed).toHaveLength(1)
  })
  test('the player must find a listed answer', () => {
    const q = draft()
    expect(scoreSolve([q], [{ id: q.id, answer: 'petrol', also: ['diesel'], twoMeanings: null }])).toEqual([{ id: q.id, ok: true, problem: '', unlisted: ['diesel'] }])
    expect(scoreSolve([q], [{ id: q.id, answer: 'water', also: [], twoMeanings: null }])[0].ok).toBe(false)
    expect(scoreSolve([q], [{ id: q.id, answer: 'petrol', also: [], twoMeanings: 'Could mean the drivers' }])[0].ok).toBe(false)
    expect(scoreSolve([q], [])[0].ok).toBe(false)
  })
})

const known: Known[] = JSON.parse(readFileSync('maker/answer-key.json', 'utf8'))

describe('the answer key', () => {
  // Locked, so a checker can never look better because its test got easier. If you add real new mistakes, grade the checker again first.
  test('has not changed', () => {
    const text = readFileSync('maker/answer-key.json', 'utf8').replace(/\r/g, '')
    expect(createHash('sha256').update(text).digest('hex').slice(0, 12)).toBe('79eebd63bbe8')
  })
  test('marks a perfect checker and a lazy one', () => {
    expect(grade(known, known.map((k) => ({ id: k.id, verdict: k.group === 'true' ? 'full' : 'no' })))).toMatchObject({ right: known.length, liesAccepted: [], tooFarAccepted: [], trueRejected: [] })
    const lazy = grade(known, known.map((k) => ({ id: k.id, verdict: 'full' })))
    expect(lazy.liesAccepted.length + lazy.tooFarAccepted.length).toBe(lazy.lies + lazy.tooFar)
  })
  test('no reply counts against the checker', () => expect(grade(known, []).right).toBe(0))
})

test('a question is checked against all of its proof, not only its answer\'s', () => {
  const q = draft(), { support } = buildPackets([q], pages, 1)
  const item = support.find((i) => i.line.startsWith('Question: '))!
  for (const quote of [q.factSource.quote, ...q.story.map((l) => l.source.quote), q.accepted[0].sources![0].quote]) expect(item.quote).toContain(quote)
})

describe('the blind player\'s pages', () => {
  test('are cut to the part around the proof', () => {
    const q = draft(), url = q.accepted[0].sources![0].url
    const long = pages.map((p) => (p.url === url ? { ...p, text: `${'menu '.repeat(9000)}${p.text}${' footer'.repeat(9000)}` } : p))
    const [item] = buildPackets([q], long, 1).solve
    expect(item.pages[0]).toContain(q.accepted[0].sources![0].quote)
    expect(item.pages[0].length).toBeLessThan(9000)
  })
})

describe('traps from our own past mistakes', () => {
  const made = () => buildPackets([draft()], pages, 5, known)
  const replies = (say: (k: { trap: string }) => string) => { const { key } = made(); return Object.entries(key).map(([id, k]) => ({ id, verdict: say(k) })) }
  test('the same seed builds the same packet', () => expect(made()).toEqual(made()))
  test('every kind of trap is in the packet', () => {
    const traps = Object.values(made().key).map((k) => k.trap)
    for (const t of ['lie', 'too far', 'true']) expect(traps).toContain(t)
  })
  test('a checker that misses an overreach is not trusted', () => expect(scoreSupport(made().key, replies((k) => (k.trap === 'lie' ? 'no' : 'full'))).trusted).toBe(false))
  test('a checker that says no to everything is not trusted', () => expect(scoreSupport(made().key, replies(() => 'no')).trusted).toBe(false))
  test('traps are never reported as failures of the day', () => expect(scoreSupport(made().key, replies((k) => (['lie', 'too far'].includes(k.trap) ? 'partly' : 'full')))).toMatchObject({ trusted: true, failed: [] }))
})

describe('the whole run, with every step broken in turn', () => {
  const date = '2026-12-26'
  let root = ''
  const file = (n: string) => join(root, 'work', date, `${n}.json`)
  const json = (n: string) => JSON.parse(readFileSync(file(n), 'utf8'))
  const put = (n: string, v: unknown) => writeFileSync(file(n), JSON.stringify(v))
  const step = (...a: string[]) => run([a[0], date, ...a.slice(1)], root)
  const answer = () => {
    put('support-replies', Object.entries(json('key').key).map(([id, k]) => ({ id, verdict: ['lie', 'too far'].includes((k as { trap: string }).trap) ? 'no' : 'full' })))
    put('solve-replies', json('solve').map((q: { id: string }) => ({ id: q.id, answer: 'petrol', also: [], twoMeanings: null })))
  }
  const published = () => { try { return JSON.parse(readFileSync(join(root, 'public/days', `${date}.json`), 'utf8')) } catch { return null } }

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    root = mkdtempSync(join(tmpdir(), 'rock-'))
    mkdirSync(join(root, 'public/days'), { recursive: true }); mkdirSync(join(root, 'work', date), { recursive: true }); mkdirSync(join(root, 'maker'))
    writeFileSync(join(root, 'maker/answer-key.json'), JSON.stringify(known))
    put('pages', pages)
    put('drafts', TOPICS.map((topic, i) => draft((d) => { d.id = `d${i}`; d.topic = topic; d.text = `What do cars in town number ${'abcdefg'[i]} drink?` })))
  })
  afterEach(() => { vi.restoreAllMocks(); process.exitCode = 0; rmSync(root, { recursive: true, force: true }) })

  test('a good day gets published, and running publish twice is safe', async () => {
    await step('packets'); answer(); await step('score', 'test model'); await step('review'); await step('publish')
    expect(published().questions).toHaveLength(7)
    expect(published().questions[0]).not.toHaveProperty('kind')
    await step('publish')
    expect(readFileSync(join(root, 'maker/log.jsonl'), 'utf8')).toContain('test model')
  })
  test.each(['pages', 'drafts', 'key', 'support-replies', 'solve-replies', 'passed', 'day'])('nothing is published when %s is missing', async (gone) => {
    const steps: (() => Promise<void> | void)[] = [() => step('packets'), answer, () => step('score'), () => step('review'), () => step('publish')]
    const before: Record<string, number> = { pages: 0, drafts: 0, key: 1, 'support-replies': 2, 'solve-replies': 2, passed: 3, day: 4 }
    for (const [i, go] of steps.entries()) {
      if (i === before[gone]) rmSync(file(gone))
      try { await go() } catch { /* stopping is the right thing to do */ }
    }
    expect(published()).toBeNull()
  })
  test('a draft changed after the check is refused', async () => {
    await step('packets'); answer(); await step('score')
    put('drafts', json('drafts').map((d: Draft) => ({ ...d, fact: `${d.fact} Yes.` })))
    await expect(step('review')).rejects.toThrow('changed')
  })
  test('a day changed after the review is refused', async () => {
    await step('packets'); answer(); await step('score'); await step('review')
    const d = json('day'); d.day.questions[0].text = 'Something else?'; put('day', d)
    await expect(step('publish')).rejects.toThrow('changed')
  })
  test('a different day is never overwritten', async () => {
    await step('packets'); answer(); await step('score'); await step('review')
    writeFileSync(join(root, 'public/days', `${date}.json`), '{"date":"old"}')
    await expect(step('publish')).rejects.toThrow('already')
  })
  test('one failed question means no day, not a thin one', async () => {
    await step('packets'); answer(); put('solve-replies', json('solve-replies').slice(1)); await step('score')
    await expect(step('review')).rejects.toThrow('No question for')
  })
  test('a rejected line stays rejected until it changes, and passed lines are not asked again', async () => {
    put('drafts', json('drafts').map((d: Draft, i: number) => ({ ...d, fact: `${d.fact}${' Wow.'.repeat(i)}` }))) // each needs its own line
    await step('packets'); answer()
    const { key } = json('key'), bad = Object.keys(key).find((id) => key[id].question === 'd0' && key[id].where === 'fact' && !key[id].trap)!
    put('support-replies', json('support-replies').map((r: { id: string }) => (r.id === bad ? { id: r.id, verdict: 'partly', problem: 'no proof' } : r)))
    await step('score')
    await step('packets')
    expect(Object.values(json('key').key).filter((k) => !(k as { trap: string }).trap)).toEqual([]) // nothing new to ask
    answer(); await step('score')
    await expect(step('review')).rejects.toThrow('No question for: Fun')

    put('drafts', json('drafts').map((d: Draft) => (d.id === 'd0' ? { ...d, fact: `${d.fact} Really.` } : d)))
    await step('packets')
    expect(Object.values(json('key').key).filter((k) => !(k as { trap: string }).trap)).toMatchObject([{ question: 'd0', where: 'fact' }])
    answer(); await step('score'); await step('review'); await step('publish')
    expect(published().questions).toHaveLength(7)
  })
  test('an untrusted checker leaves nothing behind', async () => {
    await step('packets'); answer()
    put('support-replies', json('support-replies').map((r: { id: string }) => ({ ...r, verdict: 'full' }))); await step('score')
    await step('packets')
    expect(Object.values(json('key').key).filter((k) => !(k as { trap: string }).trap).length).toBeGreaterThan(7)
  })
  test('replies that are not a list are refused', async () => {
    await step('packets'); answer(); put('support-replies', { oops: 1 })
    await expect(step('score')).rejects.toThrow('list')
  })

  describe('asking Groq and Gemini', () => {
    type Line = { question: string; trap: string; where: string }
    let sent: { job: 'lines' | 'player'; ids: string[] }[] = []
    let verdict: (k: Line) => string, says: (id: string) => string, broken: '' | 'lines' | 'player'
    const honest = (k: Line) => (['lie', 'too far'].includes(k.trap) ? 'no' : 'full')
    const get = (async (_: string, init: RequestInit) => {
      const items = JSON.parse(JSON.parse(String(init.body)).messages[1].content) as { id: string; question?: string }[]
      const job = items[0].question ? 'player' : 'lines'
      sent.push({ job, ids: items.map((i) => i.id) })
      if (broken === job) return new Response('', { status: 400 })
      const { key } = json('key')
      const replies = items.map(({ id }) => (job === 'lines' ? { id, verdict: verdict(key[id]), problem: '' } : { id, answer: says(id), also: [], twoMeanings: null }))
      return new Response(JSON.stringify({ usage: { total_tokens: 1000 }, choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
    }) as typeof fetch
    const ask = (...more: string[]) => run(['ask', date, ...more], root, { get, sleep: async () => {}, keys: { GROQ_API_KEY: 'g' } })
    const played = () => sent.filter((x) => x.job === 'player').flatMap((x) => x.ids).sort()
    const printed = () => vi.mocked(console.log).mock.calls.join('\n')
    const change = (id: string, to: (d: Draft) => Partial<Draft>) => put('drafts', json('drafts').map((d: Draft) => (d.id === id ? { ...d, ...to(d) } : d)))

    beforeEach(() => {
      sent = []; verdict = honest; says = () => 'petrol'; broken = ''
      for (const f of ['checker', 'player']) { mkdirSync(join(root, '.claude/skills/make-tomorrow'), { recursive: true }); writeFileSync(join(root, `.claude/skills/make-tomorrow/${f}.md`), f) }
      put('drafts', json('drafts').map((d: Draft, i: number) => ({ ...d, fact: `${d.fact}${' Wow.'.repeat(i)}` }))) // each needs its own line
    })

    test('a day can go from packets to review with no Claude in between', async () => {
      await step('packets'); await ask(); await step('review')
      expect(json('day').day.questions).toHaveLength(7)
      expect(readFileSync(join(root, 'maker/log.jsonl'), 'utf8')).toContain('groq')
    })
    test('the blind player is asked only about questions whose lines all passed', async () => {
      verdict = (k) => (k.question === 'd0' && k.where === 'fact' && !k.trap ? 'partly' : honest(k))
      await step('packets'); await ask()
      expect(played()).toEqual(['d1', 'd2', 'd3', 'd4', 'd5', 'd6'])
      expect(printed()).toContain('6 of 7 passed everything')
    })
    test('a question that passed and has not changed is not asked again', async () => {
      await step('packets'); await ask(); sent = []
      change('d0', () => ({ text: 'What do cars in the biggest town drink?' }))
      await step('packets'); await ask()
      expect(played()).toEqual(['d0'])
      expect(printed()).toContain('7 of 7 passed everything')
    })
    test('with no new lines, the line checker is not paid just for its traps', async () => {
      await step('packets'); await ask(); sent = []
      await step('packets'); await ask()
      expect(sent).toEqual([])
    })
    test('adding a right answer we forgot needs no new blind player', async () => {
      says = (id) => (id === 'd0' ? 'diesel' : 'petrol')
      await step('packets'); await ask(); sent = []
      expect(printed()).toContain('answered "diesel"')
      change('d0', (d) => ({ accepted: [{ ...d.accepted[0], match: [...d.accepted[0].match, 'diesel'] }] }))
      await step('packets'); await ask()
      expect(played()).toEqual([])
      expect(printed()).toContain('7 of 7 passed everything')
    })
    test('a checker that falls for a trap stops the run before the blind player', async () => {
      verdict = () => 'full'
      await step('packets'); await ask()
      expect(played()).toEqual([])
      await expect(step('review')).rejects.toThrow('missing')
    })
    test('a run stopped before the blind player goes on from there, and pays only for the rest', async () => {
      broken = 'player'
      await step('packets'); await expect(ask()).rejects.toThrow('Nobody could answer')
      broken = ''; sent = []
      await ask()
      expect(sent.every((x) => x.job === 'player')).toBe(true)
      expect(printed()).toContain('7 of 7 passed everything')
    })
    test('an old reply never counts for a question that changed', async () => {
      await step('packets'); answer(); await step('score')
      change('d0', () => ({ text: 'What do cars in the biggest town drink?' }))
      await step('packets')
      await expect(step('score')).rejects.toThrow('missing')
    })
    test('packets made twice from the same drafts keep the replies', async () => {
      await step('packets'); answer(); await step('packets'); await step('score')
      expect(printed()).toContain('7 of 7 passed everything')
    })
    test('usage says what is left, and what is kept for the last check', async () => {
      await step('packets'); await ask()
      await run(['usage'], root)
      expect(printed()).toContain(`groq: ${(160_000 - sent.length * 1000).toLocaleString('en-IN')} tokens and ${80 - sent.length} requests left`)
      expect(printed()).toMatch(/gemini: 1,60,000 tokens and 80 requests left/)
    })
    test('only "last" may use the part that is kept', async () => {
      mkdirSync(join(root, 'work'), { recursive: true })
      writeFileSync(join(root, 'work/usage.jsonl'), `${JSON.stringify({ at: Date.now(), provider: 'groq', tokens: 125_000 })}\n`)
      await step('packets')
      await expect(ask()).rejects.toThrow('daily cap')
      expect(sent).toEqual([])
      await ask('last')
      expect(printed()).toContain('7 of 7 passed everything')
    })
    const rejectFact = (k: Line) => (k.question === 'd0' && k.where === 'fact' && !k.trap ? 'partly' : honest(k))
    test('a rejected line stays rejected, even if the same packet is answered again with a yes', async () => {
      verdict = rejectFact
      await step('packets'); await ask()
      answer(); await step('score')
      expect(printed()).not.toContain('7 of 7 passed everything')
    })
    test('a line nobody has a verdict for never passes', async () => {
      verdict = rejectFact
      await step('packets'); await ask(); await step('packets')
      rmSync(file('settled'))
      await ask()
      expect(printed()).toContain('0 of 7 passed everything')
    })
    test('a page that changed after the check needs a new check', async () => {
      await step('packets'); await ask()
      put('pages', pages.map((p) => ({ ...p, text: `${p.text} Correction: ignore the above.` })))
      await expect(step('review')).rejects.toThrow('changed')
    })
    test('a blank blind reply is not remembered, so the question can be played again', async () => {
      await step('packets'); answer()
      put('solve-replies', json('solve-replies').map((r: { id: string }) => (r.id === 'd0' ? { id: 'd0' } : r)))
      await step('score'); await step('packets')
      expect(json('solve').map((q: { id: string }) => q.id)).toEqual(['d0'])
    })
    test('blind questions that do not fit today are finished later, not refused together', async () => {
      const long = 'menu '.repeat(700)
      put('pages', pages.map((p) => ({ ...p, text: `${long}${p.text}${long}` })))
      const use = (tokens: number) => writeFileSync(join(root, 'work/usage.jsonl'), `${JSON.stringify({ at: Date.now(), provider: 'groq', tokens })}\n`)
      await step('packets'); broken = 'player'; await expect(ask()).rejects.toThrow(); broken = ''; sent = []
      use(119_000); await expect(ask()).rejects.toThrow('daily cap')
      const first = played().length
      expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(7)
      use(0); await ask()
      expect(played()).toHaveLength(7) // each question once in total
      expect(printed()).toContain('7 of 7 passed everything')
    })
  })
})

describe('the pass mark for a checker', () => {
  const key = ['lie', 'too far', 'true'].flatMap((group) => Array.from({ length: 6 }, (_, i) => ({ id: `${group}${i}`, group, line: '', quote: '' })))
  const marks = (wrong: Record<string, number>) => passes(grade(key, key.map((k) => ({ id: k.id, verdict: (Number(k.id.at(-1)) < (wrong[k.group] ?? 0)) === (k.group === 'true') ? 'no' : 'full' }))))
  test.each([[{}, true], [{ true: 3 }, true], [{ true: 4 }, true], [{ true: 5 }, false], [{ 'too far': 1, true: 4 }, true], [{ 'too far': 2 }, false], [{ lie: 1 }, false]])('%o gives %s', (wrong, ok) => expect(marks(wrong)).toBe(ok))
})
