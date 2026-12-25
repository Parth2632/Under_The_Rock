import { askAll, pieces, VERDICTS, type Tools } from './ask'

const items = Array.from({ length: 4 }, (_, i) => ({ id: `L${i}`, line: 'x'.repeat(3000) }))
type Sent = { url: string; ids: string[] }
/** A pretend service. `reply` decides what each request gets. */
function setup(reply: (sent: Sent, n: number) => Response | 'ok') {
  const sent: Sent[] = [], waits: number[] = []
  const tools: Tools = {
    keys: { GROQ_API_KEY: 'secret-g', GEMINI_API_KEY: 'secret-m' },
    sleep: async (ms) => { waits.push(ms) },
    get: (async (url: string, init: RequestInit) => {
      const ids = (JSON.parse(JSON.parse(String(init.body)).messages[1].content) as { id: string }[]).map((i) => i.id)
      sent.push({ url: url.includes('groq') ? 'groq' : 'gemini', ids })
      const r = reply(sent.at(-1)!, sent.length)
      return r === 'ok' ? answer(ids) : r
    }) as unknown as typeof fetch,
  }
  return { sent, waits, tools }
}
const answer = (ids: string[]) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: ids.map((id) => ({ id, verdict: 'full', problem: '' })) }) } }] }))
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
test('a missing key moves on, and a refused key is never printed', async () => {
  const { sent, tools } = setup(() => new Response('bad key secret-m', { status: 401 }))
  tools.keys.GROQ_API_KEY = undefined
  const message = await ask(tools).catch((e: Error) => e.message)
  expect(message).toMatch(/no GROQ_API_KEY/)
  expect(message).toMatch(/401 bad key \[key\]/)
  expect(message).not.toMatch(/secret/)
  expect(sent).toHaveLength(1)
})
