import { makeChecker } from './checker'

const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }))
const YES = { counts: true, same: '', category: 'Rare' }

test('sends the day, the question and the words, and nothing about the player', async () => {
  const get = reply(YES)
  expect(await makeChecker(get as unknown as typeof fetch).check('2026-12-28', 2, 'go to court')).toEqual(YES)
  const [url, init] = get.mock.calls[0] as unknown as [string, RequestInit]
  expect([url, init.body]).toEqual(['/api/v1/check', '{"day":"2026-12-28","question":2,"said":"go to court"}'])
})
test('a strange reply is no verdict', async () => {
  for (const odd of [null, {}, { counts: 'yes', same: '', category: 'Rare' }, { ...YES, category: 'Common' }]) expect(await makeChecker(reply(odd) as unknown as typeof fetch).check('d', 0, 'x')).toBeNull()
})
test('after a failure it stops asking for a minute, so nobody waits for nothing', async () => {
  let time = 0
  const get = reply({}, 503), checker = makeChecker(get as unknown as typeof fetch, () => time)
  expect(await checker.check('d', 0, 'a')).toBeNull()
  expect(await checker.check('d', 0, 'b')).toBeNull()
  expect(get).toHaveBeenCalledTimes(1)
  time = 60_001
  await checker.check('d', 0, 'c')
  expect(get).toHaveBeenCalledTimes(2)
})
test('a very long answer is never sent', async () => {
  const get = reply(YES)
  expect(await makeChecker(get as unknown as typeof fetch).check('d', 0, 'a'.repeat(41))).toBeNull()
  expect(get).not.toHaveBeenCalled()
})
