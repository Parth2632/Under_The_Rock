// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { romanWord, unknownWords } from '../src/story/roman'
import type { Day, Story } from './facts'
import type { Tools } from './ask'
import { repeated, daysReady, newsFirst, hindiFaults, linesIn, makePicture, NAMES, nextTales, patched, planOf, seedOf, STARTS, toTell, type Desk, type Written } from './picture'
import { jobs, voices } from './voices'

const example = JSON.parse(readFileSync('.claude/skills/make-tomorrow/picture-example.json', 'utf8')) as Written
const day = JSON.parse(readFileSync('maker/facts/backup-7.json', 'utf8')) as Day, from = day.stories.find((s) => s.id === 'pepsi-jet')!
const file = JSON.parse(readFileSync('public/stories/pepsi-jet.json', 'utf8')), h = file.hi
const hindi = [h.match, h.about, h.start.from, h.start.say, h.start.go, ...h.moments.flatMap((m: { say: string; ask: string; choices: string[]; other: string; reply: string }) => [m.say, m.ask, ...m.choices, m.other, m.reply]), ...h.end, h.recall.ask, h.recall.line, ...h.told] as string[]
const known = Array.from({ length: 12 }, (_, i) => ({ id: `K${i}`, group: ['lie', 'too far', 'true'][i % 3], line: `Known line ${i}`, quote: `Known quote ${i}`, right: '' }))
const planted = /Fat people|great leader|diabetes|was hit|from that state/
type Item = Record<string, string> & { fix?: string[] }

/** Plays every AI: the writer, the line checker, the last reader, the player and the Hindi teller. */
function desk(set: { writer?: (again: boolean) => Written; early?: RegExp; asleep?: boolean; unkind?: RegExp; guess?: string; muddled?: RegExp; hindi?: (again: boolean) => string[]; spell?: { hindi: string; english: string }[]; wrong?: RegExp; look?: Desk['look']; start?: number; avoid?: string[]; stopAt?: string; proof?: string[]; more?: object } = {}) {
  const sent: string[] = [], models: string[] = [], asked: Item[] = [], checked: Item[] = []; let stopAt = set.stopAt
  const get = (async (_u: string, init: RequestInit) => {
    const { messages, model } = JSON.parse(String(init.body)), items = JSON.parse(messages[1].content) as Item[], rules = messages[0].content as string
    const job = rules.startsWith('This is a first reading') ? 'early' : rules.startsWith('WRITE') ? 'write' : rules.startsWith('You repair') ? 'repair' : rules.startsWith('CHECK') ? 'check' : rules.startsWith('KIND') ? 'kind' : rules.startsWith('You play') ? 'play' : rules.startsWith('You are a grandmother') ? 'hear' : rules.startsWith('You get Hindi words') ? 'spell' : 'hindi'; if (job === stopAt) { stopAt = undefined; return new Response('PerDay', { status: 429 }) } sent.push(job); models.push(model); if (job === 'write' || job === 'repair') asked.push(...items); if (job === 'check') checked.push(...items)
    const replies = items.map((i) => {
      if (job === 'write') return { ...(set.writer ?? (() => example))('fix' in i), id: i.id }
      if (job === 'repair') { const better = (set.writer ?? (() => example))(true); return { id: i.id, changes: (i.fix as unknown as { at: string }[]).map(({ at }) => { const now = at.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], better); return { at, line: [now].flat().join('; '), proof: set.proof ?? [] } }), ...set.more } }
      if (job === 'kind') return { id: i.id, problem: '', rule: 'none', verdict: planted.test(i.line) || set.unkind?.test(i.line) ? 'not fine' : 'fine' }
      if (job === 'early') return { id: i.id, problem: 'says more than the quote', verdict: set.early?.test(i.line) ? 'partly' : 'full' }
      if (job === 'play') return { id: i.id, pick: set.guess ?? 'first' }
      if (job === 'spell') return { id: i.id, words: set.spell ?? [] }
      if (job === 'hear') return { id: i.id, problem: 'whose?', verdict: set.muddled?.test(i.line) ? 'not clear' : 'clear' }
      if (job === 'hindi') return { id: i.id, hindi: (set.hindi ?? (() => hindi))('fix' in i) }
      const k = known.find((x) => x.line === i.line), lie = !k && !JSON.stringify(example).replaceAll('*', '').includes(JSON.stringify(i.line).slice(1, -1))
      return { id: i.id, problem: '', verdict: set.asleep || (k ? k.group === 'true' : !lie && !set.wrong?.test(i.line)) ? 'full' : 'no' }
    })
    return new Response(JSON.stringify({ usage: { total_tokens: 9 }, choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
  }) as unknown as typeof fetch
  const kept = new Map<string, never>(), t = { get, sleep: async () => {}, keys: { GROQ_API_KEY: 'a', GEMINI_API_KEY: 'b' }, budget: { allows: () => true, spend: () => {} }, saved: { get: (p: string) => kept.get(p), set: (p: string, r: never) => kept.set(p, r) }, last: false } as unknown as Tools
  const d: Desk = { look: set.look, start: set.start, avoid: set.avoid, rules: 'WRITE', checker: 'CHECK', kind: 'KIND', known, seed: 5, checkers: [{ name: 'groq', url: 'x', model: 'c', keyName: 'GROQ_API_KEY', effort: 'medium', answer: 2800, patience: 9, dayTokens: 9e9, dayRequests: 999 }] }
  return { sent, models, asked, checked, make: async () => { const s = await makePicture(from, d, t); return Array.isArray(s) ? null : s } }
}

test('a good reply becomes the same story we drew by hand, in both languages', async () => {
  const story = await desk().make()
  expect(story?.moments.map((m) => m.reply)).toEqual(file.moments.map((m: { reply: string }) => m.reply))
  expect(story?.hi?.told).toEqual(h.told)
  expect(story?.sources[0].url).toBe(from.sources[0].url)
})
test('names get their English spelling for Hinglish, and a wrong one is left out', async () => {
  const word = unknownWords(hindi)[0]
  expect((await desk().make())?.hi?.spell).toBeUndefined()
  expect((await desk({ spell: [{ hindi: word, english: 'Zq Zq' }, { hindi: 'नकली', english: 'fake' }] }).make())?.hi?.spell).toBeUndefined()
  expect((await desk({ spell: [{ hindi: word, english: romanWord(word) }] }).make())?.hi?.spell).toEqual({ [word]: romanWord(word) })
})
test('a run stopped by a limit goes on from there, and pays for no finished step twice', async () => {
  const whole = desk(), cut = desk({ stopAt: 'kind' }); await whole.make()
  await expect(cut.make()).rejects.toThrow(/used up/)
  expect(await cut.make()).not.toBeNull()
  expect([...cut.sent].sort()).toEqual([...whole.sent].sort())
})
test('what the robot sees on the screen repairs the finished draft', async () => {
  const seen = [['words are cut'], []], d = desk({ look: async () => seen.shift()!, writer: (again) => (again ? { ...example, about: 'one boy and one very big jet' } : example) })
  expect(await d.make()).not.toBeNull()
  expect(d.asked[1]).toMatchObject({ fix: ['words are cut'], before: { match: example.match } })
  expect(await desk({ look: async () => ['words are cut'] }).make()).toBeNull()
})
test('the next first draft comes from another writer, who hears why the last one was refused', async () => {
  const d = desk({ start: 1, avoid: ['too easy'] }); await d.make()
  expect(d.models[0]).not.toBe('gemini-4-helium')
  expect(d.asked[0]).toMatchObject({ avoid: ['too easy'] })
  expect(seedOf('a', 0)).not.toBe(seedOf('a', 1))
})
test('only the scene with the mistake goes back, and the corrected one passes', async () => {
  const bad = structuredClone(example); bad.moments[2].scene = ['enter dragon left']; bad.told[1].picture = 'home: dragon'
  const d = desk({ writer: (again) => (again ? { ...example, about: 'not asked for' } : bad) }), made = await d.make()
  expect(made?.about).toBe(file.about)
  expect(made?.moments[2].scene).toEqual((await desk().make())?.moments[2].scene)
  expect(d.sent.filter((s) => s === 'write' || s === 'repair')).toEqual(['write', 'repair'])
  expect(d.asked[1].fix).toMatchObject([{ at: 'moments.2.scene', why: expect.stringMatching(/dragon/) }, { at: 'told.1.picture', why: expect.stringMatching(/dragon/) }])
  expect(d.sent.indexOf('check')).toBeGreaterThan(1) // no check is paid for before the scenes are right
})
test('one unproved line is repaired alone, and every other word and scene stays', async () => {
  const bad = structuredClone(example); bad.moments[1].reply = 'He was a famous and very rich man.'
  const d = desk({ writer: (again) => (again ? { ...example, about: 'not asked for' } : bad) }), story = await d.make()
  expect(story?.moments[1].reply).toBe(file.moments[1].reply)
  expect(story?.about).toBe(file.about)
  expect(d.sent.filter((s) => s === 'write' || s === 'repair')).toEqual(['write', 'repair'])
  expect(d.asked[1].fix).toMatchObject([{ at: 'moments.1.reply', line: bad.moments[1].reply, room: 66 }])
})
test('a repair can name one more fact, but never one that does not exist, and never touches a line that passed', async () => {
  const w = structuredClone(example), out = patched(w, [{ at: 'moments.0.say', line: 'New line.', proof: ['2', '99'] }, { at: 'who', line: 'Someone else', proof: [] }, { at: 'moments.1.say', line: 'Not asked', proof: [] }], ['moments.0.say', 'who'], ['1', '2', '3'])
  expect(out.moments[0].say).toBe('New line.')
  expect(out.moments[0].proof).toEqual([...new Set([...example.moments[0].proof, '2'])].sort())
  expect(out.who).toBe(example.who)
  expect(out.moments[1].say).toBe(example.moments[1].say)
  expect(w).toEqual(example)
})
test('the page before the story must say who the player is', async () => {
  const d = desk({ writer: (again) => (again ? example : { ...example, from: 'In 1996, Pepsi showed an advert with a jet.' }) })
  expect((await d.make())?.start.from).toBe(file.start.from)
  expect(d.asked[1].fix).toMatchObject([{ at: 'from', why: expect.stringMatching(/who the player is/) }])
})
test('nothing comes out when a line stays unproven, unkind, or names no fact', async () => {
  expect(await desk({ wrong: /Five investors/ }).make()).toBeNull()
  expect(await desk({ unkind: /concert ticket/ }).make()).toBeNull()
  expect(await desk({ writer: () => ({ ...example, sayProof: [] }) }).make()).toBeNull()
})
test('the line checker is told which real person "you" is, and that person must be in the facts', async () => {
  const d = desk(); await d.make()
  const mine = d.checked.filter((i) => !i.line.startsWith('Known')), you = mine.filter((i) => /\byou/i.test(i.line))
  expect(you.length).toBeGreaterThan(0)
  expect(you.every((i) => i.quote.startsWith('In this story "you" is John Leonard.'))).toBe(true)
  expect(mine.filter((i) => !/\byou/i.test(i.line)).some((i) => i.quote.includes('In this story'))).toBe(false)
  const stranger = desk({ writer: () => ({ ...example, who: 'Ratan Tata' }) })
  expect(await stranger.make()).toBeNull()
  expect(stranger.sent).not.toContain('check')
})
test('a checker that falls for a trap counts for nothing', async () => expect(await desk({ asleep: true }).make()).toBeNull())
test('Hindi with a changed number goes back, and never gets out', async () => {
  const wrong = hindi.map((l) => l.replace('1999', '1998')), d = desk({ hindi: (again) => (again ? hindi : wrong) })
  expect(await d.make()).not.toBeNull()
  expect(d.sent.filter((s) => s === 'hindi')).toHaveLength(2)
  expect(await desk({ hindi: () => wrong }).make()).toBeNull()
  expect(hindiFaults(linesIn(planOf(example, from)), hindi)).toEqual([])
  expect(hindiFaults(['It is *5* pm.'], ['It is 5 pm.'])[0]).toMatch(/not in Hindi.*\*/)
})
test('a story everybody guesses goes back to the writer', async () => {
  const d = desk({ writer: () => ({ ...example, moments: example.moments.map((m) => ({ ...m, real: 'first' as const })) }) }); await d.make()
  expect(d.sent.filter((s) => s === 'write').length).toBeGreaterThan(1)
})
test('a joke nobody would get goes back, in both languages, but a doubt alone never stops a story', async () => {
  const d = desk({ muddled: /concert ticket/, writer: (again) => (again ? { ...example, moments: example.moments.map((m) => ({ ...m, other: m.other.replace('it concert ticket', 'only the dog can wear it') })) } : example) })
  expect(await d.make()).not.toBeNull()
  expect(d.sent.filter((s) => s === 'write')).toHaveLength(1)
  expect(d.sent.filter((s) => s === 'repair')).toHaveLength(1)
  const doubt = desk({ muddled: /./ })
  expect(await doubt.make()).not.toBeNull()
  expect(doubt.sent.filter((s) => s === 'hindi')).toHaveLength(2)
})
test('a start button in the player\'s own voice goes back, because the narrator says it', async () => {
  expect(await desk({ writer: () => ({ ...example, go: 'I want that jet' }) }).make()).toBeNull()
  const d = desk({ writer: (again) => (again ? example : { ...example, go: 'Get my jet' }) })
  expect(await d.make()).not.toBeNull()
  expect(await desk({ hindi: () => hindi.map((l, i) => (i === 3 ? 'मुझे विमान चाहिए' : l)) }).make()).toBeNull()
})
test('days are filled in order, a day that exists or has begun is left alone, and yesterday is asked about', () => {
  const tales = [{ date: '2027-01-03', stories: ['a', 'b'] }]
  expect(nextTales(tales, ['a', 'c', 'b', 'd', 'e'], '2027-01-02')).toEqual([{ date: '2027-01-04', stories: ['c'], old: 'a' }, { date: '2027-01-05', stories: ['d'], old: 'c' }, { date: '2027-01-06', stories: ['e'], old: 'd' }])
  expect(nextTales([], ['c'], '2027-01-02')).toEqual([{ date: '2027-01-03', stories: ['c'] }]); expect(nextTales(tales, ['a', 'b'], '2027-01-02')).toEqual([])
  expect(daysReady([...tales, { date: '2027-01-05', stories: ['x', 'y'] }], '2027-01-02')).toBe(1)
})
test('major news plays the day after tomorrow, tomorrow stays, and no story is lost or told twice', () => {
  const tales = [{ date: '2027-01-02', stories: ['z'] }, { date: '2027-01-03', stories: ['a'], old: 'z' }, { date: '2027-01-04', stories: ['b'], old: 'a' }, { date: '2027-01-05', stories: ['c'], old: 'b' }]
  expect(newsFirst(tales, 'big', '2027-01-02')).toEqual([{ date: '2027-01-04', stories: ['big'], old: 'a' }, { date: '2027-01-05', stories: ['b'], old: 'big' }, { date: '2027-01-06', stories: ['c'], old: 'b' }])
  expect(newsFirst(tales.slice(0, 2), 'big', '2027-01-02')).toEqual([])
})
test('a weak line found by the first reader is repaired before the real checker is asked, and the first reader approves nothing', async () => {
  const bad = { ...example, say: `${example.say.slice(0, 40)} today` }, d = desk({ early: / today$/, writer: (again) => (again ? example : bad) })
  expect(await d.make()).not.toBeNull()
  expect(d.sent.indexOf('repair')).toBeLessThan(d.sent.indexOf('check')); expect(d.checked.some((i) => i.line === bad.say)).toBe(false)
  expect(await desk({ wrong: /concert ticket|jet/ }).make()).toBeNull() // it said "full" to everything here, and the real checker still refuses
})
test('a first reader who doubts everything, or is not there, stops nothing', async () => {
  const d = desk({ early: /./ }); expect(await d.make()).not.toBeNull(); expect(d.sent.filter((s) => s === 'early')).toHaveLength(2)
  expect(await desk({ stopAt: 'early' }).make()).not.toBeNull()
})
test('a draft that is one line short gets more repairs, and one that never gets there still stops', async () => {
  let n = 0; const wrong = () => ({ ...example, ends: [`You take it zz${n}`, ...example.ends.slice(1)] })
  const late = desk({ unkind: / zz\d+$/, writer: (again) => (again && ++n > 2 ? example : wrong()) }); expect(await late.make()).not.toBeNull()
  expect(late.sent.filter((s) => s === 'write')).toHaveLength(1) // the same draft, never a new one
  const never = desk({ unkind: / zz\d+$/, writer: () => { n++; return wrong() } }); expect(await never.make()).toBeNull(); expect(never.sent.filter((s) => s === 'repair')).toHaveLength(4)
})
test('the page before the story, its first line and the first moment never say the same thing', async () => {
  const same = { ...example, say: 'In America, Pepsi showed a new ad on TV.' }, d = desk({ writer: (again) => (again ? example : same) })
  expect(await d.make()).not.toBeNull(); expect(JSON.stringify(d.asked[1].fix)).toMatch(/only repeats/)
})
test('a refused story lets the next one try before it gets another draft', () => {
  const days = [day], [first, second] = toTell(days, [], {}, '2027-01-02').map((s) => s.id)
  expect(second).toBeDefined()
  expect(toTell(days, [], { [first]: 1 }, '2027-01-02').slice(0, 2).map((s) => s.id)).toEqual([second, first])
  expect(toTell(days, [], { [first]: 1, [second]: 1 }, '2027-01-02')[0].id).not.toBe(second)
})
test('major news always has a place in front, then the newest news takes turns with it, then our list, then older finds. Careful, sad and drawn stories never come', () => {
  const s = (id: string, more: Partial<Story> = {}): Story => ({ ...from, id, age: 'This week', question: 'How?', about: 'a goat', steps: from.steps.map((x) => ({ ...x, card: 'A goat walks', quote: 'q' })), ...more })
  const old = from.steps.map((x) => ({ ...x, card: 'A goat walks', quote: 'q', when: 'June 1987' })), dated = (when: string) => old.map((x) => ({ ...x, when }))
  const days: Day[] = [{ date: '2027-01-02', found: true, stories: [s('goat', { steps: dated('20 December 2026') }), s('law', { important: true, steps: dated('30 December 2026') }), s('sad', { careful: true }), s('bomb', { about: 'a bomb attack' }), s('old', { age: '1987', steps: old })] }, { date: 'x', stories: [s('sticky-notes', { age: '1968', steps: old }), s('rapid-chess', { age: 'December 2026', steps: dated('28 December 2026') }), s('phone-in-dam')] }]
  expect(toTell(days, ['lake'], {}, '2027-01-02').map((x) => x.id)).toEqual(['law', 'rapid-chess', 'goat', 'sticky-notes', 'old'])
  const two = [{ date: 'x', stories: [s('kbc-ghee', { steps: dated('30 December 2026') }), s('jimothy', { steps: dated('29 December 2026') }), s('half-built-toll', { important: true, steps: dated('18 December 2026') }), s('food-warning-labels', { important: true, steps: dated('26 November 2026') })] }]
  expect(toTell(two, [], {}, '2027-01-02').map((x) => x.id)).toEqual(['half-built-toll', 'kbc-ghee', 'food-warning-labels', 'jimothy'])
  expect(toTell(days, ['lake'], {}, '2028-01-02').map((x) => x.id)).toEqual(['sticky-notes', 'rapid-chess', 'goat', 'law', 'old']) // a year later nothing in it is news
  expect(toTell(days, ['lake', 'sticky-notes', 'rapid-chess', 'law', 'old'], { goat: STARTS }, '2027-01-02')).toEqual([])
  expect(NAMES).toMatch(/pigeon/)
})
test('small voice jobs share a request, and two failures in a row stop the run', async () => {
  const n: Record<string, number> = { host: 12, a: 3, b: 41, c: 0 }
  expect(jobs(['host', 'a', 'b', 'c', 'a'], (x, l) => (l === 'hi' ? n[x] : 0))).toEqual([{ name: 'host+a', lang: 'hi' }, { name: 'b', lang: 'hi' }])
  let asked = 0
  await voices(['b', 'd', 'e'], { gemini: '', groq: '' }, async () => { asked++; throw new Error('429') }, () => 41)
  expect(asked).toBe(2)
})
test('a question that only repeats the line before it goes back alone', async () => {
  expect(repeated([{ say: 'x', reply: 'Fans started a street party after the World Cup win.' }, { say: 'Fans start a street party, and there is a crowd.', reply: '' }])).toHaveLength(1)
  expect(repeated([{ say: 'x', reply: 'Fans started a street party after the World Cup win.' }, { say: 'There is a crowd at the party. Look closely.', reply: '' }])).toEqual([])
  for (const f of readdirSync('public/stories').filter((x) => x.endsWith('.json'))) expect(repeated(JSON.parse(readFileSync(`public/stories/${f}`, 'utf8')).moments), f).toEqual([])
  const bad = structuredClone(example); bad.moments[2].say = 'Five investors lent the $700,000 to Leonard.'
  const d = desk({ writer: (again) => (again ? example : bad) }), story = await d.make()
  expect(story?.moments[2].say).toBe(example.moments[2].say); expect(d.asked[1].fix).toMatchObject([{ at: 'moments.2.say' }])
})
