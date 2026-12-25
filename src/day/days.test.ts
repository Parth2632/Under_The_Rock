// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { judge } from '../judge/judge'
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
  ...real('backup-5', 'right', 'people we voted for', 'the people we elected', 'people who won elections', "people's representatives", 'representatives of the people',
    'MPs elected by the public', 'mps and mlas elected by the people', 'electoral college', 'M.P.', 'm.l.a', 'legislators', 'elected leaders'),
  ...real('backup-5', 'unlisted', 'mps, not the public', 'janta nahi, MP'),
  ...real('backup-5', 'wrong', 'the people', 'citizens', 'janta'),
  ...real('backup-6', 'right', 'neptune', 'I think Neptune'),
  ...real('backup-6', 'unlisted', 'not neptune'),
  ...real('backup-6', 'wrong', 'pluto', 'uranus', 'venus'),
  ...real('backup-3', 'right', '5 lakh', '₹5,00,000', '5 lakhs', 'five lakh rupees', 'only 5 lakh', '5L'),
  ...real('backup-3', 'unlisted', '5 crore'),
  ...real('backup-3', 'wrong', 'all of it', '8 lakh', 'nothing', '1 lakh'),
  ...real('backup-7', 'unlisted', 'not the constitution', 'high court'),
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

// Hard rule: no political figures, parties, party symbols or slogans in anything a player reads.
// This only catches the names listed here. Reading each day before it goes out is still the real check.
const BANNED = /\b(modi|gandhi|nehru|ambedkar|shah|kejriwal|mamata|yogi|adityanath|prasad|murmu|vajpayee|patel|savarkar|godse|truman|trump|biden|putin|xi jinping|bjp|bharatiya janata|congress|aap|aam aadmi|tmc|trinamool|dmk|aiadmk|shiv sena|ncp|cpi|cpm|rjd|jdu|bsp|samajwadi|tdp|rss|nda|lotus|kamal|jhadu|viksit bharat|prime minister|chief minister|shri|smt)\b/i
test.each(files)('%s names no political figure or party', (file) => {
  const day: Day = JSON.parse(readFileSync(`public/days/${file}`, 'utf8'))
  const shown = day.questions.flatMap((q) => [
    q.text, q.freeHint, ...q.hints, q.fact, q.factSource.title,
    ...q.story.flatMap((l) => [l.text, l.source.title]),
    ...q.accepted.flatMap((a) => [a.name, a.why, ...a.sources.map((s) => s.title)]),
    ...q.wrong.flatMap((w) => [w.why, ...w.sources.map((s) => s.title)]),
  ])
  expect(shown.filter((line) => BANNED.test(line))).toEqual([])
})
