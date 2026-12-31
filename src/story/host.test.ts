import { goodbye, greet, HOST, hostLines, hurry, invite, isYours, lead, opener, pace, react } from './host'
import type { Lang } from './words'

const real = [0, 1, 0, 1, 0], all = Array.from({ length: 32 }, (_, n) => real.map((r, i) => (n >> i & 1 ? r : 1 - r)))
const praise = (lang: Lang) => (['first', 'right', 'back', 'two', 'three', 'four', 'five'] as const).flatMap((k) => HOST[lang][k])
test('whatever the player picks, praise is only for a right choice and nothing is said twice in a story', () => {
  for (const lang of ['en', 'hi'] as const) for (const id of ['lake', 'ipl', 'apple', 'x']) for (const picks of all) {
    const said = picks.map((_, i) => react(picks.slice(0, i + 1), real, id, lang)), spoken = said.filter(Boolean)
    expect(new Set(spoken).size).toBe(spoken.length)
    said.forEach((line, i) => { if (line) expect(praise(lang).includes(line), `${picks} ${line}`).toBe(picks[i] === real[i]) })
    expect(said[0]).not.toBe('')
  }
})
test('at most two shouts in a story, and some stories have one', () => {
  const shout = /^(Arre|Shabash|Kya baat|Baap re|Uff|Oho|अरे|शाबाश|क्या बात|बाप रे|उफ़|ओहो)/
  for (const lang of ['en', 'hi'] as const) { let heard = 0; for (const id of ['lake', 'ipl', 'apple']) for (const picks of all) { const n = picks.filter((_, i) => shout.test(react(picks.slice(0, i + 1), real, id, lang))).length; expect(n).toBeLessThanOrEqual(2); if (n) heard++ } expect(heard).toBeGreaterThan(40) }
})
test('while it reads aloud, a line without a recording gives way to one that has it', () => {
  const [a, b] = HOST.en.first
  expect(react([0], real, 'lake', 'en', (l) => l === a)).toBe(a)
  expect(react([0], real, 'lake', 'en', (l) => l === b)).toBe(b)
  expect(react([0], real, 'lake', 'en', () => false)).not.toBe('')
  expect(hurry('lake', 'en', () => false)).toBeUndefined()
  expect(HOST.hi.hurry).toContain(hurry('ipl', 'hi', () => true))
  expect(opener(true, 'en')).not.toBe(opener(false, 'en'))
})
test('it notices a very quick and a very slow answer, but not in the middle of a run', () => {
  const at = (ms: number, ...picks: number[]) => pace(ms, picks, real, 'lake', 'en')
  expect(HOST.en.quickRight).toContain(at(900, 0))
  expect(HOST.en.quickWrong).toContain(at(900, 1))
  expect(HOST.en.slowRight).toContain(at(30_000, 0))
  expect(HOST.en.slowWrong).toContain(at(30_000, 1))
  expect(at(9000, 0)).toBeUndefined()
  expect(at(900, 0, 1)).toBeUndefined()
  expect(pace(900, [0], real, 'lake', 'hi', () => false)).toBeUndefined()
})
test('it notices a run, the end of a run, and a comeback', () => {
  const at = (...picks: number[]) => react(picks, real, 'lake', 'en')
  expect(HOST.en.five).toContain(at(0, 1, 0, 1, 0))
  expect(HOST.en.broke).toContain(at(0, 1, 1))
  expect(HOST.en.back).toContain(at(1, 0, 0))
  expect(HOST.en.lost).toContain(at(1, 0, 1))
})
test('every tease after a wrong answer leads on to the truth, so the news never starts from nowhere', () => {
  const turn = { en: /(happened|truth|true|real one|real story|finish the story|was this)[.!]$/i, hi: /(हुआ|कुछ और|सुनिए|देती हूँ)[।!]$/ }
  for (const lang of ['en', 'hi'] as const) for (const k of ['miss', 'broke', 'again', 'lost', 'quickWrong', 'slowWrong'] as const) for (const l of HOST[lang][k]) expect(l).toMatch(turn[lang])
})
test('"if it were up to you" is said only when the choice was yours, and never the same line twice', () => {
  expect(['What will you do now?', 'How will you get them?', 'आप कैसे लाएँगे?', 'अब आप क्या करेंगे?'].map(isYours)).toEqual([true, true, true, true])
  expect(['What will the monkey do?', 'Can an animal own a photo?', 'How long will you get?', 'What will they tell you?', 'बंदर क्या करेगा?', 'वे आपसे क्या कहेंगे?', 'आपको कितना समय मिलेगा?', undefined].map(isYours)).toEqual(Array(8).fill(false))
  for (const lang of ['en', 'hi'] as const) for (const id of ['lake', 'ipl', 'x']) for (const mine of [true, false, null]) {
    const yours = real.map((_, i) => mine ?? i % 2 === 0), said = real.map((_, i) => lead(real.slice(0, i + 1).map((r) => 1 - r), real, id, lang, () => true, yours)!)
    expect(new Set(said).size).toBe(5)
    said.forEach((l, i) => { if (!yours[i]) expect(l).not.toMatch(/up to you|your way|आपकी चल|आपकी ही चल/) })
  }
})
test('every line is short, and every score has a line before the full story', () => {
  for (const lang of ['en', 'hi'] as const) { for (const [k, v] of Object.entries(HOST[lang])) if (!['hear', 'hello', 'yours', 'supposed', 'then', 'how', 'end', 'close'].includes(k)) for (const l of v as string[]) expect(l.length, l).toBeLessThanOrEqual(46); for (let n = 0; n <= 5; n++) { expect(invite(n, lang)).toBeTruthy(); expect(greet(n / 5, lang)).toBeTruthy() } }
  expect(hostLines('hi').every((l) => /[\u0900-\u097f]/.test(l))).toBe(true)
  expect(hostLines('en')).toHaveLength(hostLines('hi').length)
})
test('the last page has a title for every score, and two days in a row can differ', () => {
  for (const lang of ['en', 'hi'] as const) for (let n = 0; n <= 10; n++) { const a = goodbye(n / 10, '2027-01-02', lang), b = goodbye(n / 10, '2027-01-03', lang); expect(a).not.toBe(b); expect(goodbye(n / 10, '2027-01-02', lang, (l) => l === b)).toBe(b); for (const l of [a, b]) expect(l.length, l).toBeLessThanOrEqual(36) }
})
