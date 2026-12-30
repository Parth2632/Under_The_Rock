import { record } from './speak'
const sound = () => new Response(JSON.stringify({ audios: [Buffer.concat([Buffer.from('ID3'), Buffer.alloc(2000)]).toString('base64')] })), wait = async () => {}
test('asks again when the service is busy, and gives the file back', async () => {
  const get = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('{}', { status: 429 })).mockResolvedValueOnce(sound())
  expect((await record('नमस्ते', 'hi', 'k', { get, wait })).length).toBe(2003)
  expect(JSON.parse(get.mock.calls[0][1]!.body as string)).toMatchObject({ text: 'नमस्ते', language_code: 'hi-IN' })
})
test('no credit stops at once, and a reply that is no sound is refused', async () => {
  const broke = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 402 }))
  await expect(record('a', 'en', 'k', { get: broke, wait })).rejects.toThrow('no credit'); expect(broke).toHaveBeenCalledTimes(1)
  await expect(record('a', 'en', 'k', { get: async () => new Response('{"audios":["aGk="]}'), wait })).rejects.toThrow('not a sound')
})
