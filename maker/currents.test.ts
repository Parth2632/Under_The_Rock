import { bigHeadlines, isBig } from './currents'

const reply = (titles: string[]) => new Response(JSON.stringify({ status: 'ok', news: titles.map((title) => ({ title, url: 'https://paper.example/1' })), page: 1 }))

test('asks for news from India, with the key in the header and never in the link', async () => {
  const calls: [string, RequestInit][] = []
  const got = await bigHeadlines('secret', (async (url: string, init: RequestInit) => { calls.push([url, init]); return reply(['Navy tests an underwater robot']) }) as unknown as typeof fetch)
  expect(got).toEqual(['Navy tests an underwater robot'])
  for (const [url, init] of calls) {
    expect(url).toContain('country=IN')
    expect(url).not.toContain('secret')
    expect(init.headers).toMatchObject({ authorization: 'Bearer secret' })
  }
  expect(calls.length).toBeLessThanOrEqual(6)
})
test('sad and political headlines never make a story big', async () => {
  expect(await bigHeadlines('k', (async () => reply(['Cyclone hits the coast', 'Prime Minister opens a bridge', 'New metro line opens'])) as unknown as typeof fetch)).toEqual(['New metro line opens'])
})
test.each([[401, 'the key was refused'], [429, "today's free limit is used up"], [500, 'status 500']])('status %i says what is wrong, without the key', async (status, says) => {
  const job = bigHeadlines('secret', (async () => new Response('secret', { status })) as unknown as typeof fetch)
  await expect(job).rejects.toThrow(says)
  await expect(job).rejects.not.toThrow('secret')
})
test('a reply in another shape is an error, not a crash later', async () => {
  await expect(bigHeadlines('k', (async () => new Response('{"news":[{"title":5}]}')) as unknown as typeof fetch)).rejects.toThrow('not in the usual form')
})

describe('is a story in the news', () => {
  const headlines = ['DRDO tests underwater vehicle in Arabian Sea', 'India announces new plan for 2026']
  test('yes when a headline shares two telling words', () => expect(isBig('DRDO conducts trials of Autonomous Underwater Vehicles', headlines)).toBe(true))
  // Both of these were wrong matches in the first real test, on 25 December 2026.
  test('a joined title is one word, not two', () => expect(isBig('Council recommends a caretaker Secretary-General', ['Envoy meets the Assistant Secretary-General'])).toBe(false))
  test('festivals and months say nothing about the story', () => expect(isBig('December 25: The Christmas Snow Angel in the stars', ['Will it snow on Christmas in December?'])).toBe(false))
  test('no for one shared word', () => expect(isBig('Underwater archaeology course opens', headlines)).toBe(false))
  test('everyday words do not count', () => expect(isBig('India announces a new national plan for the year 2026', ['India announces new plan for 2026'])).toBe(false))
})
