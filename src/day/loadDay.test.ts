import { makeDay } from './fixture'
import { loadDay, todayInIndia } from './loadDay'

const now = new Date('2026-12-26T06:00:00Z')
/** A fake host. Anything not listed is a 404. */
const host = (files: Record<string, string>) =>
  (async (url: string) => {
    const name = String(url).split('/').pop()!
    return name in files ? new Response(files[name]) : new Response('missing', { status: 404 })
  }) as unknown as typeof fetch
const good = JSON.stringify(makeDay())

test('the day changes at midnight in India', () => {
  expect(todayInIndia(new Date('2026-12-26T18:29:00Z'))).toBe('2026-12-26')
  expect(todayInIndia(new Date('2026-12-26T18:30:00Z'))).toBe('2026-12-27')
})
test("loads today's file", async () =>
  expect(await loadDay(now, host({ '2026-12-26.json': good }))).toEqual({ day: makeDay(), repeat: false }))
test('a missing day uses the backup', async () =>
  expect((await loadDay(now, host({ 'backup.json': good }))).repeat).toBe(true))
test('a web page sent as 200 uses the backup', async () =>
  expect((await loadDay(now, host({ '2026-12-26.json': '<!doctype html>', 'backup.json': good }))).repeat).toBe(true))
test('a day with a missing source uses the backup', async () => {
  const bad = makeDay()
  bad.stories[1].sources = []
  expect((await loadDay(now, host({ '2026-12-26.json': JSON.stringify(bad), 'backup.json': good }))).repeat).toBe(true)
})
test('no internet for the first file still tries the backup', async () => {
  const flaky = (async (url: string) => {
    if (String(url).includes('2026-12-26')) throw new TypeError('offline')
    return new Response(good)
  }) as unknown as typeof fetch
  expect((await loadDay(now, flaky)).repeat).toBe(true)
})
test('the backup days take turns, so four missing days in a row are all different', async () => {
  const asked: string[] = []
  const four = (async (url: string) => { const name = String(url).split('/').pop()!; asked.push(name); return name.startsWith('backup') ? new Response(good) : new Response('', { status: 404 }) }) as unknown as typeof fetch
  for (let d = 1; d <= 5; d++) await loadDay(new Date(`2027-01-0${d}T06:00:00Z`), four)
  const played = asked.filter((n) => n.startsWith('backup'))
  expect(new Set(played.slice(0, 4))).toEqual(new Set(['backup.json', 'backup-2.json', 'backup-3.json', 'backup-4.json']))
  expect(played[4]).toBe(played[0])
})
test('a weak connection does not swap a started backup day for another one', async () => {
  const drops = (async (url: string) => {
    if (/backup-/.test(String(url))) throw new TypeError('offline')
    return String(url).includes('backup') ? new Response(good) : new Response('', { status: 404 })
  }) as unknown as typeof fetch
  const days = [1, 2, 3, 4].map((d) => new Date(`2027-01-0${d}T06:00:00Z`))
  const said = await Promise.all(days.map((d) => loadDay(d, drops, true).then(() => 'played', () => 'try again')))
  expect(said.filter((s) => s === 'try again')).toHaveLength(3)
})
test('throws when both fail', async () => { await expect(loadDay(now, host({}))).rejects.toThrow() })

test('works on phones without AbortSignal.timeout', async () => {
  const real = AbortSignal.timeout
  Reflect.deleteProperty(AbortSignal, 'timeout')
  try { expect((await loadDay(now, host({ '2026-12-26.json': good, 'backup.json': good }))).repeat).toBe(false) } finally { AbortSignal.timeout = real }
})
const dropsToday = (async (url: string) => {
  if (String(url).includes('2026-12-26')) throw new TypeError('offline')
  return new Response(good)
}) as unknown as typeof fetch
test('a weak connection does not swap a started day for the backup', async () => {
  await expect(loadDay(now, dropsToday, true)).rejects.toThrow('offline')
})
test('a started day whose file is gone still uses the backup', async () =>
  expect((await loadDay(now, host({ 'backup.json': good }), true)).repeat).toBe(true))
test('a rupee sign stays with its number, so the line never breaks between them', async () => {
  const d = makeDay(); d.stories[0].steps[0].card = 'Asha moves ₹ 2,00,000 or more.'
  expect((await loadDay(now, host({ '2026-12-26.json': JSON.stringify(d) }))).day.stories[0].steps[0].card).toBe('Asha moves ₹\u00a02,00,000 or more.')
})
