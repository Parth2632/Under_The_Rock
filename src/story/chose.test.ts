import { readFileSync } from 'node:fs'
import { chosenLine, firstPicks, isChosen, sendPicks, type Chosen } from './chose'
import { dareText, readBeat } from './dare'
import { earlier, loadTale, type Tale } from './tales'
import type { StoryFile } from './types'

const lake = JSON.parse(readFileSync('public/stories/lake.json', 'utf8')) as StoryFile, day = '2027-01-05', real = lake.moments.map((m) => m.real as number)
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }
const chosen = (players: number, chose: [number, number][]): Chosen => ({ date: day, players, chose: [chose] })
const even: [number, number][] = [[50, 50], [50, 50], [50, 50], [50, 50], [50, 50]]

test('it says nothing until twenty other people have played', () => {
  expect(chosenLine(chosen(20, [[10, 10], [10, 10], [10, 10], [10, 10], [10, 10]]), [lake], [real], 'en')).toBeNull()
  expect(chosenLine(chosen(21, [[10, 11], [10, 11], [10, 11], [10, 11], [10, 11]]), [lake], [real], 'en')).toMatch(/%/)
})
test('a right answer few people saw comes first, then a trap many fell for', () => {
  const few = even.map((m, i) => (i === 1 ? (real[1] ? [88, 12] : [12, 88]) : m)) as [number, number][]
  expect(chosenLine(chosen(100, few), [lake], [real], 'en')).toBe(`Only 12% chose “${lake.moments[1].choices[real[1]]}”. You did, and it was right.`)
  const wrong = real.map((r) => 1 - r), many = even.map((m, i) => (i === 0 ? (real[0] ? [68, 32] : [32, 68]) : m)) as [number, number][]
  expect(chosenLine(chosen(100, many), [lake], [wrong], 'en')).toMatch(/^68% chose .*fooled/)
  expect(chosenLine(chosen(100, even), [lake], [real], 'hi')).toMatch(/^50% लोगों/)
})
test('a strange answer from the server is not believed', () => {
  expect(isChosen(chosen(100, even), day)).toBe(true)
  for (const bad of [null, { ...chosen(100, even), date: 'x' }, chosen(60, even), chosen(100, even.slice(1)), { date: day, players: 5, chose: [[['1', 2]]] }, { ...chosen(100, even), right: [60, 60] }, { ...chosen(100, even), right: [-1] }]) expect(isChosen(bad, day)).toBe(false)
})
test('the first picks of a day are the ones sent, also after playing again', async () => {
  const kept = box(), sent: unknown[] = [], get = (async (_: string, init: RequestInit) => { sent.push(JSON.parse(String(init.body))); return new Response(JSON.stringify(chosen(1, even.map(() => [1, 0])))) }) as unknown as typeof fetch
  expect(firstPicks(day, [real], kept)).toEqual([real])
  expect(firstPicks(day, [[0, 0, 0, 0, 0]], kept)).toEqual([real])
  expect(firstPicks('2027-01-06', [[0, 0, 0, 0, 0]], kept)).toEqual([[0, 0, 0, 0, 0]])
  expect(await sendPicks(day, [real], 5, get)).not.toBeNull()
  expect(sent).toEqual([{ picks: [real], right: 5 }])
  expect(await sendPicks(day, [real], 5, (async () => new Response('', { status: 401 })) as unknown as typeof fetch)).toBeNull()
})
test('a message to a friend gives no answer away, and its link works for that day only', () => {
  const text = dareText([lake], [real], day, 'https://x.test/', 'en')
  expect(text).toContain(`🟨🟨🟨🟨🟨 ${lake.about}`)
  for (const m of lake.moments) for (const c of [...m.choices, m.reply]) if (c.length > 4) expect(text).not.toContain(c)
  expect(readBeat(`?beat=5&day=${day}`, day, 10)).toBe(5)
  for (const [s, d] of [[`?beat=5&day=${day}`, '2027-01-06'], [`?beat=11&day=${day}`, day], ['?beat=-1&day=' + day, day], ['', day]]) expect(readBeat(s, d, 10)).toBeNull()
})
test('a day without new stories plays older ones, never the same two days in a row, for as long as it takes', async () => {
  const have: Record<string, Tale> = Object.fromEntries(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-10'].map((d, i) => [d, { date: d, stories: [`s${i}`], old: 'q' }])), find = async (d: string) => have[d] ?? null
  let before = 's4'
  for (let n = 5; n < 400; n++) {
    const d = new Date(Date.parse('2026-12-30') + n * 864e5).toISOString().slice(0, 10), tale = have[d] ?? await earlier(d, find)
    expect(tale, d).not.toBeNull(); expect(tale!.stories[0]).not.toBe(before); before = tale!.stories[0]
    if (!have[d]) { expect(tale).toMatchObject({ date: d, again: true }); expect(tale!.old).toBeUndefined() }
  }
  expect(await earlier('2026-12-29', find)).toBeNull()
})
test('if 4 January has no new stories, it plays the first day again', async () => {
  const find = async (d: string) => { try { return JSON.parse(readFileSync(`public/tales/${d}.json`, 'utf8')) as Tale } catch { return null } }
  expect((await earlier('2027-01-04', find))!.stories).toEqual(['lake'])
})
test('only a missing list brings older stories, not a bad connection', async () => {
  const get = (status: number) => (async (u: string) => (String(u).includes('2027-01-05') ? new Response('', { status }) : String(u).includes('2026-12-31') || String(u).includes('2027-01-01') ? new Response(JSON.stringify({ date: String(u).slice(-15, -5), stories: ['ipl'] })) : new Response('', { status: 404 }))) as unknown as typeof fetch
  expect(await loadTale(day, get(404))).toEqual({ date: day, stories: ['ipl'], again: true })
  expect(await loadTale(day, get(500))).toBeNull()
})
test('a day that had two stories gives them in turns when it comes again', async () => {
  const find = async (d: string) => (d === '2026-12-30' ? { date: d, stories: ['a', 'b'] } : null)
  expect([(await earlier('2027-01-04', find))!.stories, (await earlier('2027-01-09', find))!.stories]).toEqual([['a'], ['b']])
})
