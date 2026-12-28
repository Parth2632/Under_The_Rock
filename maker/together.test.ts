import { BadReply, list, type askAll } from './ask'
import { together } from './together'

const schema = list({ id: { type: 'string' } }), tools = {} as Parameters<typeof askAll>[3]
const sender = (broken: (ids: string[]) => boolean = () => false) => vi.fn(async (_rules: string, _s: unknown, items: { id: string }[]) => {
  if (broken(items.map((i) => i.id))) throw new BadReply('odd')
  return { by: 'x', model: 'x', replies: [...items].reverse().map((i) => ({ ...i, got: `${i.id}!` })) }
})
const as = (s: unknown) => s as typeof askAll
const sent = (s: ReturnType<typeof sender>) => s.mock.calls.map(([rules, , items]) => `${rules}:${items.map((i) => i.id).join('')}`)

test('questions that need the same job share a request, and each gets its own reply back', async () => {
  const send = sender()
  const out = await together(['a', 'b', 'c', 'd', 'e'].map((id) => async (ask) => {
    const one = await ask('play', schema, [{ id }], tools)
    await ask('list', schema, [{ id }], tools)
    return one.replies
  }), () => 4, as(send))
  expect(out.flat()).toEqual(['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, got: `${id}!` })))
  expect(send).toHaveBeenCalledTimes(4)
  expect(sent(send).sort()).toEqual(['list:abcd', 'list:e', 'play:abcd', 'play:e'])
})
test('a question that skips a job or stops early never holds the others up', async () => {
  const send = sender()
  await together<unknown>([async () => 1, async (ask) => { await ask('play', schema, [{ id: 'b' }], tools) }, async (ask) => { await ask('play', schema, [{ id: 'c' }], tools); await ask('list', schema, [{ id: 'c' }], tools) }], () => 4, as(send))
  expect(sent(send)).toEqual(['play:bc', 'list:c'])
})
test('one odd question does not spoil the others', async () => {
  const send = sender((ids) => ids.includes('b'))
  const out = await together(['a', 'b', 'c', 'd'].map((id) => (ask) => ask('play', schema, [{ id }], tools).then(() => 'ok', (e) => (e as Error).message)), () => 4, as(send))
  expect(out).toEqual(['ok', 'odd', 'ok', 'ok'])
})
test('a used-up limit stops everybody at once, with no more requests', async () => {
  const send = vi.fn(async () => { throw new Error('limit') })
  await expect(together(['a', 'b'].map((id) => (ask) => ask('play', schema, [{ id }], tools)), () => 4, as(send))).rejects.toThrow('limit')
  expect(send).toHaveBeenCalledTimes(1)
})
test('a job that needs a request of its own gets one, and the rest still share', async () => {
  const send = sender()
  await together(['a', 'b', 'c'].map((id) => async (ask) => { await ask('play', schema, [{ id }], tools); await ask('list', schema, [{ id }], tools) }), (rules) => (rules === 'play' ? 1 : 4), as(send))
  expect(sent(send)).toEqual(['play:a', 'play:b', 'play:c', 'list:abc'])
})
