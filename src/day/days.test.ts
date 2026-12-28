// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { judge } from '../judge/judge'
import { BANNED } from './banned'
import type { Day } from './types'
import { validateDay } from './validateDay'

const files = readdirSync('public/days')
const read = (f: string): Day => JSON.parse(readFileSync(`public/days/${f}`, 'utf8'))

test('there is a backup and at least one real day', () => {
  expect(files).toContain('backup.json')
  expect(files.length).toBeGreaterThanOrEqual(2)
})
test.each(files)('%s has proof for everything', (f) => expect(validateDay(read(f))).toEqual([]))
test.each(files.filter((f) => f !== 'backup.json'))('%s is named after its own date', (f) => expect(f).toBe(`${read(f).date}.json`))

// Every phrase must lead to its own answer, or a player is told the wrong reason.
test.each(files)('%s: every phrase finds its own answer', (f) => {
  for (const q of read(f).questions) {
    for (const a of q.accepted) for (const m of a.match) expect([m, judge(m, q)]).toEqual([m, { kind: 'right', answer: a }])
    for (const w of q.wrong) for (const m of w.match) expect([m, judge(m, q)]).toEqual([m, { kind: 'wrong', answer: w }])
  }
})

// The package's import version is broken, so load it the older way.
const wordlist: Record<string, string[]> = createRequire(import.meta.url)('wordlist-english')

// Planted typos. If the first fails after adding a day, run: npm run real-words
const common = [...new Set([10, 20, 35, 40].flatMap((n) => wordlist[`english/${n}`] ?? []))].filter((w) => /^[a-z]{4,}$/.test(w))

test.each(files)('%s: a real English word is never quietly changed into an answer', (f) => {
  expect(common.length).toBeGreaterThan(20000)
  const changed = read(f).questions.flatMap((q) =>
    common.filter((w) => 'readAs' in judge(w, q)).map((w) => `${q.id}: ${w}`))
  expect(changed).toEqual([])
}, 30_000)
test.each(files)('%s: a dropped letter never turns a right answer into a wrong one', (f) => {
  for (const q of read(f).questions) {
    for (const m of q.accepted.flatMap((a) => a.match).filter((p) => /^[a-z]{5,}$/.test(p))) {
      for (let i = 1; i < m.length; i++) {
        const typo = m.slice(0, i) + m.slice(i + 1)
        expect([typo, judge(typo, q).kind]).not.toEqual([typo, 'wrong'])
      }
    }
  }
})

// Things a player might really type, and how they must be read.
const real = (id: string, kind: string, ...answers: string[]) => answers.map((a) => [id, kind, a] as const)
test.each([
  ...real('backup-1', 'right', 'my white shoes', 'wet clothes', 'my homework', 'hairstyle'),
  ...real('backup-3', 'right', 'inside the rice dabba', 'under her mattress', 'between the sarees', 'in the pocket of an old coat'),
  ...real('backup-4', 'close', 'goodbye'),
  ...real('backup-5', 'right', 'who will pay the bill', 'which movie to watch', 'the restaurant'),
  ...real('backup-6', 'right', 'my keys', 'the other sock', 'phone chargers', 'the tv remote'),
  ...real('2026-12-28-1', 'right', 'chocolate cake', 'the crumbs', 'my besties', 'birthday balloons'),
  ...real('2026-12-28-1', 'unlisted', 'laptop', 'homework'),
  ...real('2026-12-28-2', 'right', 'a big shark', 'old ship', 'plastic bottles', 'the kraken'),
  ...real('2026-12-28-3', 'right', 'call the bank', 'call my mom', 'cry a lot', 'check the number again'),
  ...real('2026-12-28-4', 'right', 'ice creams', 'cold water', 'coolers'),
  ...real('backup-2', 'right', 'an elephant', 'my school bag', 'myself'),
  ...real('backup-7', 'right', 'my homework', 'saving some money', 'cleaning my cupboard', 'the gym'),
  ...real('2026-12-28-5', 'right', 'voting machines', 'blue ink', 'the police', 'lots of patience'),
  ...real('2026-12-28-6', 'right', 'an alien', 'the earth', 'potholes', 'footprints'),
  ...real('2026-12-28-7', 'right', 'maths homework', 'my dog', 'lots of money', 'my best friend'),
  ...real('2026-12-26-1', 'unlisted', 't-shirt'),
  ...real('2026-12-26-3', 'right', 'inflation', 'inflation not weak rupee'.replace('not ', 'and '), 'to control inflation', 'to bring inflation down', 'to reduce prices', 'things got costlier', 'vegetables'),
  ...real('2026-12-26-3', 'unlisted', 'inflation is low', 'inflation went down', 'prices are falling', 'prices not rising', 'to increase inflation', 'food is cheaper'),
  ...real('2026-12-26-3', 'wrong', 'weak rupee', 'because of the falling rupee'),
  ...real('2026-12-26-4', 'right', 'sharks', 'dolphins', 'no fishing zone'),
  ...real('2026-12-26-5', 'right', 'president', 'the states'),
  ...real('2026-12-26-5', 'unlisted', 'vice president', 'up rashtrapati', 'the united states', 'state bank'),
  ...real('2026-12-26-2', 'right', 'sleepovers', 'sleepover is fake', 'the sleepovers'),
  ...real('2026-12-26-2', 'wrong', 'museums', 'guided tours', 'dance shows'),
  ...real('2026-12-26-6', 'right', 'zero', '0', 'nobody', 'no one', 'none', 'no humans', 'koi nahi'),
  ...real('2026-12-26-6', 'wrong', '3', 'three', '3 people'),
  ...real('2026-12-26-7', 'unlisted', 'did not glow'),
])('%s: %s: %s', (id, kind, text) => {
  const q = files.flatMap((f) => read(f).questions).find((x) => x.id === id)!
  expect(judge(text, q).kind).toBe(kind)
})

test.each(files)('%s names no political figure or party', (file) => {
  const day: Day = JSON.parse(readFileSync(`public/days/${file}`, 'utf8'))
  const shown = day.questions.flatMap((q) => [
    q.text, q.fact, q.factSource.title,
    ...q.story.flatMap((l) => [l.text, l.source.title]),
    ...(q.hook ? [q.hook.text, q.hook.scene ?? '', q.hook.source.title] : []),
    ...q.accepted.flatMap((a) => [a.name, a.why ?? '', ...(a.sources ?? []).map((s) => s.title)]),
    ...q.wrong.flatMap((w) => [w.why, ...w.sources.map((s) => s.title)]),
  ])
  expect(shown.filter((line) => BANNED.test(line))).toEqual([])
})
