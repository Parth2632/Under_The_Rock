import { STORY_WRITERS, askAll, askTwice, pieces, PROVIDERS, VERDICTS, WRITERS, waitFor, type Tools } from './ask'

const items = Array.from({ length: 4 }, (_, i) => ({ id: `L${i}`, line: 'x'.repeat(3000) }))
type Sent = { url: string; ids: string[] }
/** A pretend service. `reply` decides what each request gets. */
function setup(reply: (sent: Sent, n: number) => Response | 'ok') {
  const sent: Sent[] = [], waits: number[] = [], spent: number[] = [], room = { yes: true }
  const tools: Tools = {
    last: false, saved: new Map(),
    budget: { allows: () => room.yes, spend: (_, tokens) => { spent.push(tokens) }, left: () => ({ tokens: 0, requests: 0 }), close: () => {} },
    keys: { GROQ_API_KEY: 'secret-g', GEMINI_API_KEY: 'secret-m' },
    sleep: async (ms) => { waits.push(ms) },
    get: (async (url: string, init: RequestInit) => {
      const ids = (JSON.parse(JSON.parse(String(init.body)).messages[1].content) as { id: string }[]).map((i) => i.id)
      sent.push({ url: url.includes('groq') ? 'groq' : 'gemini', ids })
      const r = reply(sent.at(-1)!, sent.length)
      return r === 'ok' ? answer(ids) : r
    }) as unknown as typeof fetch,
  }
  return { sent, waits, spent, room, tools }
}
const answer = (ids: string[]) => new Response(JSON.stringify({ usage: { total_tokens: 1234 }, choices: [{ message: { content: JSON.stringify({ replies: ids.map((id) => ({ id, verdict: 'full', problem: '' })) }) } }] }))
const ask = (tools: Tools) => askAll('Check these.', VERDICTS, items, tools)

test('small items share a request and a big one goes alone', () => {
  expect(pieces([{ a: 1 }, { a: 2 }, { a: 'x'.repeat(90) }], 50).map((p) => p.length)).toEqual([2, 1])
})
test('groq answers everything when it can', async () => {
  const { sent, tools } = setup(() => 'ok')
  const { by, replies } = await ask(tools)
  expect(by).toMatch(/^groq/)
  expect(replies.map((r) => r.id)).toEqual(['L0', 'L1', 'L2', 'L3'])
  expect(sent.every((s) => s.url === 'groq')).toBe(true)
})
test('if groq stops halfway, gemini answers the whole packet, never just the rest', async () => {
  const { sent, tools } = setup((s, n) => (s.url === 'groq' && n > 2 ? new Response('', { status: 429, headers: { 'retry-after': '3000' } }) : 'ok'))
  const { by, replies } = await ask(tools)
  expect(by).toMatch(/^gemini/)
  expect(replies).toHaveLength(4)
  expect(sent.filter((s) => s.url === 'gemini').flatMap((s) => s.ids)).toEqual(['L0', 'L1', 'L2', 'L3'])
})
test('a short limit is waited out, for as long as the service asks', async () => {
  const { waits, tools } = setup((_, n) => (n === 1 ? new Response('', { status: 429, headers: { 'retry-after': '20' } }) : 'ok'))
  expect((await ask(tools)).by).toMatch(/^groq/)
  expect(waits).toEqual([20_000])
})
test('a reply that leaves an item out is not accepted', async () => {
  const { sent, tools } = setup((s, n) => (n === 1 ? answer(['someone else']) : answer(s.ids)))
  expect((await ask(tools)).replies).toHaveLength(4)
  expect(sent[1].ids).toEqual(sent[0].ids)
})
test('a service that keeps timing out is left after two tries, and goes last for the rest of the run', async () => {
  const { sent, tools } = setup((s) => { if (s.url === 'groq') throw new DOMException('too slow', 'TimeoutError'); return 'ok' })
  tools.resting = new Set()
  expect((await askAll('Check.', VERDICTS, items.slice(0, 1), tools)).by).toMatch(/^gemini/)
  expect(sent.map((s) => s.url)).toEqual(['groq', 'groq', 'gemini'])
  sent.length = 0
  expect((await askAll('Check.', VERDICTS, items.slice(1, 2), tools)).by).toMatch(/^gemini/)
  expect(sent.map((s) => s.url)).toEqual(['gemini'])
})
test('a story writer that is slow or busy hands over quickly, because the next one has its own limit', async () => {
  const slow = setup((s) => { if (s.url === 'gemini') throw new DOMException('too slow', 'TimeoutError'); return 'ok' })
  await askAll('Write.', VERDICTS, items.slice(0, 1), slow.tools, STORY_WRITERS).catch(() => {}); expect(slow.sent).toHaveLength(4)
  const busy = setup(() => new Response('{}', { status: 503 }))
  await askAll('Write.', VERDICTS, items.slice(0, 1), busy.tools, STORY_WRITERS).catch(() => {}); expect(busy.sent).toHaveLength(8)
})
test('there is a second Gemini writer with its own free limit, for when the first is overloaded', () => {
  expect(new Set(WRITERS.map((w) => w.model)).size).toBe(3)
  expect(new Set(WRITERS.map((w) => w.name)).size).toBe(3)
  expect(WRITERS[1].keyName).toBe('GEMINI_API_KEY')
})
describe('asking the checker twice', () => {
  const say = (verdict: (id: string, n: number) => string) => {
    const s = setup(() => 'ok')
    const get = (async (_: string, init: RequestInit) => {
      const ids = (JSON.parse(JSON.parse(String(init.body)).messages[1].content) as { id: string }[]).map((i) => i.id)
      s.sent.push({ url: _.includes('groq') ? 'groq' : 'gemini', ids })
      const n = ids[0] === 'L0' ? 1 : 2
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: ids.map((id) => ({ id, verdict: verdict(id, n), problem: verdict(id, n) === 'full' ? '' : `round ${n}` })) }) } }] }))
    }) as unknown as typeof fetch
    return { ...s, tools: { ...s.tools, get } }
  }
  const small = items.slice(0, 2).map((i) => ({ ...i, line: 'short' }))
  test('a line only counts when both answers say yes', async () => {
    const { tools } = say((id, n) => (id === 'L1' && n === 2 ? 'partly' : 'full'))
    const { replies } = await askTwice('Check.', VERDICTS, small, tools)
    expect(replies).toEqual([{ id: 'L0', verdict: 'full', problem: '' }, { id: 'L1', verdict: 'partly', problem: 'round 2' }])
  })
  test('a no in the first answer stays, whatever the second says', async () => {
    const { tools } = say((id, n) => (id === 'L0' && n === 1 ? 'no' : 'full'))
    expect((await askTwice('Check.', VERDICTS, small, tools)).replies[0]).toMatchObject({ verdict: 'no', problem: 'round 1' })
  })
  test('the second time the lines come in the other order, from the same service', async () => {
    const { tools, sent } = say(() => 'full')
    await askTwice('Check.', VERDICTS, small, tools)
    expect(sent).toEqual([{ url: 'groq', ids: ['L0', 'L1'] }, { url: 'groq', ids: ['L1', 'L0'] }])
  })
  test('answers from two services are never mixed: if one cannot finish both rounds, the other does both', async () => {
    const { tools, sent } = setup((s) => (s.url === 'groq' && s.ids[0] === 'L1' ? new Response('', { status: 400 }) : 'ok'))
    expect((await askTwice('Check.', VERDICTS, small, tools)).by).toMatch(/^gemini/)
    expect(sent.map((s) => s.url)).toEqual(['groq', 'groq', 'gemini', 'gemini'])
  })
  test('one line alone is still asked twice', async () => {
    const { tools, sent } = say(() => 'full')
    await askTwice('Check.', VERDICTS, small.slice(0, 1), tools)
    expect(sent).toHaveLength(2)
  })
})
test('a missing key moves on, and a refused key is never printed', async () => {
  const { sent, tools } = setup(() => new Response('bad key secret-m', { status: 401 }))
  tools.keys.GROQ_API_KEY = undefined
  const message = await ask(tools).catch((e: Error) => e.message)
  expect(message).toMatch(/no GROQ_API_KEY/)
  expect(message).toMatch(/401 bad key \[key\]/)
  expect(message).not.toMatch(/secret/)
  expect(sent).toHaveLength(1)
})

const stop = () => new Response('', { status: 400 })
test('a stopped run continues with the pieces it already has', async () => {
  let broken = true
  const { sent, tools } = setup((s) => (broken && s.ids[0] === 'L1' ? stop() : 'ok'))
  await expect(ask(tools)).rejects.toThrow()
  broken = false; sent.length = 0
  expect((await ask(tools)).replies.map((r) => r.id)).toEqual(['L0', 'L1', 'L2', 'L3'])
  expect(sent.map((s) => s.ids)).toEqual([['L1'], ['L2'], ['L3']])
})
test('a saved reply from groq is never used for gemini', async () => {
  const { sent, tools } = setup((s) => (s.url === 'groq' && s.ids[0] === 'L2' ? stop() : 'ok'))
  expect((await ask(tools)).by).toMatch(/^gemini/)
  expect(sent.filter((s) => s.url === 'gemini').flatMap((s) => s.ids)).toEqual(['L0', 'L1', 'L2', 'L3'])
})
test('new instructions are asked again, even about the same lines', async () => {
  const { sent, tools } = setup(() => 'ok')
  await ask(tools); sent.length = 0
  await askAll('Check these harder.', VERDICTS, items, tools)
  expect(sent).toHaveLength(4)
})
test('nothing is sent when the budget says no, and saved replies still work', async () => {
  const { sent, room, tools } = setup(() => 'ok')
  room.yes = false
  await expect(ask(tools)).rejects.toThrow(/daily cap/)
  expect(sent).toHaveLength(0)
  room.yes = true; await ask(tools)
  room.yes = false
  expect((await ask(tools)).replies).toHaveLength(4)
})
test('a packet that will not fit is refused before its first piece, not halfway', async () => {
  const { sent, tools } = setup(() => 'ok')
  let asked: number[] = []
  tools.budget.allows = (_, tokens, _last, requests) => { asked.push(tokens, requests ?? 1); return false }
  await expect(ask(tools)).rejects.toThrow(/daily cap/)
  expect(asked[1]).toBe(4)
  expect(asked[0]).toBeGreaterThan(4 * 2800)
  expect(sent).toHaveLength(0)
})
test('the real token count from the reply is what gets spent', async () => {
  const { spent, tools } = setup(() => 'ok')
  await ask(tools)
  expect(spent).toEqual([1234, 1234, 1234, 1234])
})
test('a lost reply counts as a guess, a refused request as a request with no tokens', async () => {
  const { spent, tools } = setup((_, n) => { if (n === 1) throw new Error('timed out'); return n === 2 ? new Response('', { status: 429 }) : 'ok' })
  await ask(tools)
  expect(spent[0]).toBeGreaterThan(2800)
  expect(spent.slice(1, 3)).toEqual([0, 1234])
})
test('retries stop when the budget runs out', async () => {
  const { sent, room, tools } = setup((s) => { if (s.url === 'groq') { room.yes = false; throw new Error('timed out') } return 'ok' })
  await expect(ask(tools)).rejects.toThrow(/daily cap/)
  expect(sent).toHaveLength(1)
})

test('a packet gemini already finished is not asked again when groq comes back', async () => {
  let limited = true
  const { sent, tools } = setup((s) => (limited && s.url === 'groq' ? stop() : 'ok'))
  await ask(tools); limited = false; sent.length = 0
  expect((await ask(tools)).by).toMatch(/^gemini/)
  expect(sent).toEqual([])
})
test('being offline costs nothing and is not tried for long', async () => {
  const { sent, spent, tools } = setup(() => { throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } }) })
  await expect(ask(tools)).rejects.toThrow(/no connection/)
  expect(spent).toEqual([])
  expect(sent.length).toBeLessThanOrEqual(6)
})
test('a packet bigger than a whole day says so, instead of "tomorrow"', async () => {
  const { room, tools } = setup(() => 'ok')
  room.yes = false
  const huge = Array.from({ length: 60 }, (_, i) => ({ id: `L${i}`, line: 'x'.repeat(5000) }))
  await expect(askAll('Check these.', VERDICTS, huge, tools)).rejects.toThrow(/fewer drafts/)
})
test.each([{ verdict: 'maybe', problem: '' }, { problem: '' }, { verdict: 'full', problem: 4 }])('a reply of the wrong shape is asked again: %o', async (bad) => {
  const { tools } = setup((s, n) => (n === 1 ? new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: [{ id: s.ids[0], ...bad }] }) } }] })) : 'ok'))
  expect((await ask(tools)).replies[0]).toEqual({ id: 'L0', verdict: 'full', problem: '' })
})
test('a reply cut off halfway counts its tokens, and is tried only once more', async () => {
  const { sent, spent, tools } = setup(() => new Response(JSON.stringify({ error: { code: 'json_validate_failed', message: 'Failed to generate JSON' } }), { status: 400 }))
  await expect(askAll('Check these.', VERDICTS, items.slice(0, 1), tools, [PROVIDERS[0]])).rejects.toThrow('Failed to generate JSON')
  expect(sent).toHaveLength(2)
  expect(spent.every((n) => n > 2800)).toBe(true)
})
test('a service that thinks longer gets fewer lines at a time, so its reply fits', async () => {
  const short = Array.from({ length: 12 }, (_, i) => ({ id: `L${i}`, line: 'x'.repeat(400) }))
  const { sent, tools } = setup(() => 'ok')
  await askAll('Check these.', VERDICTS, short, tools, [{ ...PROVIDERS[0], effort: 'medium' }])
  const medium = sent.length
  await askAll('Check these.', VERDICTS, short, tools, [{ ...PROVIDERS[0], effort: 'low' }])
  expect(medium).toBeGreaterThan(sent.length - medium)
})
test('the writer never asks for more than its minute allows, and a request that can never fit is not repeated', async () => {
  const bodies: { max_completion_tokens: number; reasoning_effort: string }[] = []
  const { sent, tools } = setup(() => new Response(JSON.stringify({ error: { message: 'Request too large for model on output tokens per minute (OTPM): Limit 1000, Requested 1400' } }), { status: 429, headers: { 'retry-after': '5' } }))
  const get = tools.get
  tools.get = ((u: string, init: RequestInit) => { bodies.push(JSON.parse(String(init.body))); return get(u, init) }) as typeof fetch
  await expect(askAll('Write.', VERDICTS, items.slice(0, 1), tools, [WRITERS.at(-1)!])).rejects.toThrow('too large')
  expect(sent).toHaveLength(1)
  expect(bodies[0].max_completion_tokens).toBeLessThanOrEqual(1000)
  expect(bodies[0].reasoning_effort).toBe('none')
})
test('a service too busy to start costs no tokens, only a request', async () => {
  const { spent, tools } = setup((_, n) => (n < 3 ? new Response('', { status: 503 }) : 'ok'))
  await askAll('Check these.', VERDICTS, items.slice(0, 1), tools, [PROVIDERS[1]])
  expect(spent).toEqual([0, 0, 1234])
})
test('gemini gets longer to answer than groq, because it is slow when busy', () => {
  expect(PROVIDERS[1].patience).toBeGreaterThanOrEqual(150)
  expect(PROVIDERS[0].patience).toBe(60)
})
test('a service that says its day is used up is left at once, without trying again', async () => {
  const { sent, waits, tools } = setup((s) => (s.url === 'gemini' ? new Response('{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}', { status: 429 }) : 'ok'))
  await askAll('Write.', VERDICTS, items, tools, [PROVIDERS[1], PROVIDERS[0]])
  expect(sent.filter((s) => s.url === 'gemini')).toHaveLength(1)
  expect(waits).toEqual([])
})
test('the next request waits until it fits in the minute, so none is wasted on being too fast', async () => {
  const { waits, sent, tools } = setup((s) => new Response(answer(s.ids).body, { headers: { 'x-ratelimit-limit-tokens': '8000', 'x-ratelimit-remaining-tokens': '100' } }))
  tools.pace = new Map()
  await ask(tools)
  expect(sent).toHaveLength(4)
  expect(waits).toHaveLength(3)
  expect(waits.every((ms) => ms > 20_000 && ms <= 60_000)).toBe(true)
})
test('the wait gets shorter as the minute passes, and a service that says nothing is not waited for', () => {
  const pace = { at: 0, left: 0, full: 8000 }
  expect([waitFor(pace, 4000, 0), waitFor(pace, 4000, 20_000), waitFor(pace, 4000, 30_000), waitFor(undefined, 4000, 0)]).toEqual([30_000, 10_000, 0, 0])
  expect(waitFor(pace, 20_000, 0)).toBe(60_000)
})
