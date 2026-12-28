import { older, remember, shelve, type Kept } from './shelf'
import { rested, sameSubject } from './subject'
import type { Candidate } from './draft'

const story = (more: Partial<Candidate> = {}): Candidate => ({ topic: 'India', title: 'Metro rail network now covers 26 cities', url: 'https://www.pib.gov.in/m', posted: '2026-12-01', kind: 'news', ...more })
const kept = (more: Partial<Kept> = {}): Kept => ({ topic: 'India', title: 'Metro rail network now covers 26 cities', url: 'https://www.pib.gov.in/m', posted: '2026-12-01', first: '2026-12-01', seen: ['2026-12-01', '2026-12-02'], ...more })
const line = 'Metro rail reaches a new city'

describe('the news shelf', () => {
  test('keeps an official story the papers also write about, and never the paper\'s own words', () => {
    const shelf = remember([], [story(), story({ url: 'u2', title: 'Office notice about chairs' })], [line], '2026-12-02')
    expect(shelf).toEqual([kept({ first: '2026-12-02', seen: ['2026-12-02'] })])
    expect(JSON.stringify(shelf)).not.toContain('reaches')
  })
  test('a kept story counts again on each new day the papers write about it, but only once a day', () => {
    const twice = remember(remember([kept()], [], [line], '2026-12-05'), [], [line], '2026-12-05')
    expect(twice[0].seen).toEqual(['2026-12-01', '2026-12-02', '2026-12-05'])
  })
  test('pages that never change are not news, so they are never kept', () => expect(remember([], [story({ kind: 'always' })], [line], '2026-12-02')).toEqual([]))
  test('a month is enough for a story seen twice. Only one seen on 7 days stays for a year', () => {
    const seven = kept({ url: 'big', seen: ['1', '2', '3', '4', '5', '6', '7'].map((d) => `2026-12-0${d}`) })
    expect(older([kept(), seven], '2026-12-20').map((c) => c.url)).toEqual(['big', 'https://www.pib.gov.in/m'])
    expect(older([kept(), seven], '2027-02-20').map((c) => c.url)).toEqual(['big'])
    expect(older([kept(), seven], '2028-02-20')).toEqual([])
    expect(remember([kept(), seven], [], [], '2027-02-20').map((k) => k.url)).toEqual(['big'])
  })
  test('a story of this week is fresh news, and one seen on a single day may be a wrong match, so neither is offered', () => {
    expect(older([kept()], '2026-12-08')).toEqual([])
    expect(older([kept({ seen: ['2026-12-01'] })], '2026-12-20')).toEqual([])
  })
  test('without a date in the feed, its age counts from the day we first saw it', () => {
    expect(older([kept({ posted: null })], '2026-12-20')[0]).toMatchObject({ kind: 'big', posted: null })
  })
})

describe('putting older news on offer', () => {
  const old = (topic: Candidate['topic'], url: string) => kept({ topic, url, title: `Title ${url}` })
  const shelf = [old('India', 'a'), old('World', 'b'), old('Science and tech', 'c')], use = { date: '2026-12-20', past: [], dropped: {}, taken: 0 }
  test('at most 2 topics a day may use it', () => {
    const out = shelve({ India: [], World: [], 'Science and tech': [] }, shelf, use)
    expect(Object.values(out).flat()).toHaveLength(2)
    expect(Object.values(shelve({ India: [], World: [] }, shelf, { ...use, taken: 2 })).flat()).toEqual([])
  })
  test('a topic with a fresh story in the news keeps it, and old news never pushes out fresh news', () => {
    const big = story({ url: 'fresh', big: true }), dull = story({ url: 'dull', topic: 'World' }), always = story({ url: 'always', topic: 'World', kind: 'always' })
    const out = shelve({ India: [big], World: [dull, always] }, shelf, use)
    expect(out.India).toEqual([big])
    expect(out.World!.map((c) => c.url)).toEqual(['dull', 'b', 'always'])
  })
  test('a story we used, or one that failed today, is not offered again', () => {
    expect(shelve({ India: [] }, shelf, { ...use, past: [{ date: '2026-12-12', urls: ['a'], texts: [] }] }).India).toEqual([])
    expect(shelve({ India: [] }, shelf, { ...use, dropped: { India: ['a'] } }).India).toEqual([])
  })
})

describe('one subject over several days', () => {
  const day = (date: string, ...titles: string[]) => ({ date, urls: [], texts: [], titles })
  const title = 'Metro rail network grows again'
  test('two shared telling words make the same subject. The names of offices do not count', () => {
    expect(sameSubject(title, 'Underwater metro rail opens')).toBe(true)
    expect(sameSubject('NASA space telescope finds ice', 'NASA space station gets a garden')).toBe(false)
  })
  test('it waits until 3 days have passed in between', () => {
    expect(rested(title, [day('2026-12-17', 'Metro rail in 26 cities')], '2026-12-20')).toBe(false)
    expect(rested(title, [day('2026-12-16', 'Metro rail in 26 cities')], '2026-12-20')).toBe(true)
  })
  test('it stops at 3 times a month', () => {
    const three = ['2026-12-01', '2026-12-06', '2026-12-11'].map((d) => day(d, 'Metro rail in 26 cities'))
    expect(rested(title, three, '2026-12-20')).toBe(false)
    expect(rested(title, three, '2027-01-02')).toBe(true)
  })
  test('other subjects never wait, and days from before titles were kept do not stop it', () => {
    expect(rested(title, [day('2026-12-19', 'Snow leopards counted'), { date: '2026-12-19', urls: [], texts: [] }], '2026-12-20')).toBe(true)
  })
})
