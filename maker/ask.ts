/**
 * Sends a packet to Groq, or to Gemini if Groq can't finish, so checking a day doesn't need the Claude app.
 * One model answers the whole packet. The traps only prove the model that saw them, so answers are never mixed.
 */
export interface Provider { name: string; url: string; model: string; keyName: string }
export const PROVIDERS: Provider[] = [
  { name: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'openai/gpt-oss-120b', keyName: 'GROQ_API_KEY' },
  { name: 'gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-helium', keyName: 'GEMINI_API_KEY' },
]
type Json = Record<string, unknown>
type Item = { id: string }
export interface Tools { get: typeof fetch; sleep: (ms: number) => Promise<void>; keys: Record<string, string | undefined> }

const PIECE = 5000 // letters per request. Groq's free plan allows 8,000 tokens a minute, answer included.
const ANSWER_TOKENS = 2800
const TRIES = 6, WAIT_MS = 60_000
/** A longer wait means the day's free limit is used up, not the minute's. */
const LONGEST_WAIT = 90

const text = { type: 'string' }
const list = (fields: Json): Json => ({
  type: 'object', additionalProperties: false, required: ['replies'],
  properties: { replies: { type: 'array', items: { type: 'object', additionalProperties: false, required: Object.keys(fields), properties: fields } } },
})
export const VERDICTS = list({ id: text, verdict: { type: 'string', enum: ['full', 'partly', 'no'] }, problem: text })
export const ANSWERS = list({ id: text, answer: text, also: { type: 'array', items: text }, twoMeanings: { type: ['string', 'null'] } })

/** Groups items so each request stays small. A big item goes alone. */
export function pieces<T>(items: T[], size = PIECE): T[][] {
  const out: T[][] = []
  let room = 0
  for (const item of items) {
    const length = JSON.stringify(item).length
    if (!out.length || length > room) { out.push([]); room = size }
    out.at(-1)!.push(item)
    room -= length
  }
  return out
}

async function askOnce(p: Provider, instructions: string, schema: Json, items: Item[], { get, sleep, keys }: Tools): Promise<Item[]> {
  const key = keys[p.keyName]!
  const body = JSON.stringify({
    model: p.model, temperature: 0, max_completion_tokens: ANSWER_TOKENS, reasoning_effort: 'low',
    response_format: { type: 'json_schema', json_schema: { name: 'replies', strict: true, schema } },
    messages: [
      { role: 'system', content: `${instructions}\n\nThere are no files here. The packet is the next message. Reply with {"replies": [...]}, one entry per item.` },
      { role: 'user', content: JSON.stringify(items) },
    ],
  })
  let last = ''
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    let wait = 2 ** attempt
    try {
      const res = await get(p.url, { method: 'POST', signal: AbortSignal.timeout(WAIT_MS), headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body })
      if (res.ok) {
        const data = await res.json() as { choices?: { message?: { content?: string } }[] }
        const { replies } = JSON.parse(data.choices?.[0]?.message?.content ?? '') as { replies: Item[] }
        const asked = new Set(items.map((i) => i.id)), got = new Set(replies.map((r) => r.id))
        if (replies.length === asked.size && got.size === asked.size && [...got].every((id) => asked.has(id))) return replies
        last = 'left out or repeated some items'
      } else {
        // Never print a key, even if the service repeats it back.
        last = `status ${res.status} ${(await res.text()).replaceAll(key, '[key]').slice(0, 200)}`
        if (res.status !== 429 && res.status < 500) break // asking again won't help
        wait = Math.max(wait, Number(res.headers.get('retry-after')) || 0)
        if (wait > LONGEST_WAIT) { last = 'the free limit is used up for now'; break }
      }
    } catch (e) { last = (e as Error).message.replaceAll(key, '[key]') }
    if (attempt < TRIES) await sleep(wait * 1000)
  }
  throw new Error(last)
}

/** The first provider that answers every item wins. Each one starts the packet from the beginning. */
export async function askAll(instructions: string, schema: Json, items: Item[], tools: Tools, providers = PROVIDERS): Promise<{ by: string; replies: Item[] }> {
  const problems: string[] = []
  for (const p of providers) {
    if (!tools.keys[p.keyName]) { problems.push(`${p.name}: no ${p.keyName} in .env.local`); continue }
    try {
      const replies: Item[] = []
      for (const piece of pieces(items)) replies.push(...await askOnce(p, instructions, schema, piece, tools))
      return { by: `${p.name} ${p.model}`, replies }
    } catch (e) { problems.push(`${p.name}: ${(e as Error).message}`) }
  }
  throw new Error(`Nobody could answer.\n${problems.join('\n')}`)
}
