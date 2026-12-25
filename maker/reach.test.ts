import { expect, test } from 'vitest'
import { checkSites, note } from './reach'

const text = '<p>' + 'Scientists found a new kind of quiet fish near the coast today. '.repeat(40) + '</p>'
const feed = (link: string) => `<rss><item><title>New fish found</title><link>${link}</link></item></rss>`
const web = (answer: (url: string) => Response) => (async (url: string) => {
  const res = answer(url)
  Object.defineProperty(res, 'url', { value: url })
  return res
}) as unknown as typeof fetch
const rowFor = async (name: string, get: typeof fetch) => (await checkSites(get, 7, 20)).find((r) => r.name === name)!

test('a site is fine only when its list and one story both open', async () => {
  const row = await rowFor('NASA (science)', web((u) => new Response(u.endsWith('/feed/') ? feed('https://www.nasa.gov/fish') : text)))
  expect(row).toMatchObject({ ok: true })
  expect(row.says).toContain('1 found')
})
test('a blocked list is reported with its status', async () => {
  expect(await rowFor('RBI (money)', web(() => new Response('', { status: 403 })))).toMatchObject({ ok: false, says: 'list: status 403' })
})
test('a "prove you are human" page that opens normally is not counted as working', async () => {
  expect(await rowFor('PIB (India)', web(() => new Response('<p>Please verify you are human</p>')))).toMatchObject({ ok: false, says: 'list opened, but had no stories in it' })
})
test('a list that opens while its stories are blocked is a failure', async () => {
  const row = await rowFor('NASA (science)', web((u) => (u.endsWith('/feed/') ? new Response(feed('https://www.nasa.gov/fish')) : new Response('', { status: 403 }))))
  expect(row).toMatchObject({ ok: false })
  expect(row.says).toContain('story: status 403')
})
test('a history list may have nothing for one date', async () => {
  expect(await rowFor('NASA history', web(() => new Response('[]')))).toMatchObject({ ok: true })
})
test('notes for GitHub stay on one line, whatever a site sends back', () => {
  expect(note({ name: 'A', ok: false, says: 'bad\n::error::fake 5%' })).toBe('::error title=A::bad%0A::error::fake 5%25')
  expect(note({ name: 'A', ok: true, says: 'fine' })).toBe('::notice title=A::fine')
})
test('PIB with no releases yet today still has to open an older story', async () => {
  const empty = '<p>Displaying 0 Press Releases</p><p>***No Release Found***</p>'
  const site = (story: () => Response) => web((u) => (u.includes('allRel') ? new Response(empty) : story()))
  expect(await rowFor('PIB (India)', site(() => new Response(text)))).toMatchObject({ ok: true, says: expect.stringContaining('none yet today, older story opened') })
  expect(await rowFor('PIB (India)', site(() => new Response('', { status: 403 })))).toMatchObject({ ok: false, says: 'none yet today, older story: status 403' })
})
