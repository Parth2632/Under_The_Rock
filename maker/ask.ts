import { createHash } from 'node:crypto'
import { HELD_BACK, type Budget, type Limit } from './budget'

/**
 * Sends a packet to Groq, or to Gemini if Groq can't finish, so checking a day doesn't need the Claude app.
 * One model answers the whole packet. The traps only prove the model that saw them, so answers are never mixed.
 * Good replies are saved, so a stopped run goes on from there and nothing is paid for twice.
 */
export interface Provider extends Limit { url: string; model: string; keyName: string; /** How long it thinks first. */ effort: 'none' | 'low' | 'medium'; /** The longest reply, thinking included. */ answer: number; /** Seconds to wait for a reply. */ patience: number; /** Others with their own limit wait behind it, so it is asked once more when busy, and never again when slow. */ relay?: true }
/**
 * The caps are ours, set below the real limits. Groq's page lists 200,000 tokens and 100 requests a day for this model (25 December 2026).
 * Gemini's own refusal on 28 December 2026 named its limit: 20 requests a day for this model. Its day starts at 1:30 pm in India in winter. The tokens are a guess.
 */
export const PROVIDERS: Provider[] = [
  { name: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'openai/gpt-oss-120b', patience: 60, effort: 'medium', answer: 2800, keyName: 'GROQ_API_KEY', dayTokens: 160_000, dayRequests: 80 },
  { name: 'gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-4-helium', patience: 180, effort: 'medium', answer: 2800, keyName: 'GEMINI_API_KEY', dayTokens: 160_000, dayRequests: 20, midnight: 'America/Los_Angeles' },
]
/**
 * The big Gemini model was overloaded on 28 December 2026. This lighter one answered in 10 seconds with a clear question and true quotes. That was one try.
 * Google counts each model's free limit by itself. It thinks less, or thinking uses up the room for the answer.
 */
const SPARE: Provider = { ...PROVIDERS[1], dayRequests: 150, name: 'gemini spare', model: 'gemini-3.1-flash-lite', effort: 'low', answer: 8000, patience: 90 }
/**
 * Gemini writes, because its questions were better in the first real test, and Groq checks. No model checks its own work.
 * The backup is another Groq model, because each model has its own free limit there, so it never eats the checker's tokens.
 * Our account may only get 1,000 tokens a minute out of it, so it writes without thinking first.
 */
/** Players see the picture stories first, so everything else leaves the big Gemini model enough requests for one more. */
const FOR_PICTURES = 10
export const WRITERS: Provider[] = [{ ...PROVIDERS[1], answer: 8000, keep: FOR_PICTURES }, SPARE, { ...PROVIDERS[0], name: 'groq writer', model: 'qwen/qwen3.8-27b', effort: 'none', answer: 1000 }]
/**
 * Google counts each model's free limit by itself, so more strong models mean more stories (31 December 2026: these answered or were busy on our free key,
 * and 4-carbon, 4-neon and 3.1-pro said their free limit is 0). 20 requests a day is measured for the first one and a guess for the others. A real refusal stops only that model.
 */
export const STORY_WRITERS: Provider[] = ['gemini-4-helium', 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash'].map((model, i) => ({ ...PROVIDERS[1], model, ...(i && { name: model.replace('-flash', '') }), answer: 16_000, patience: 200, keep: 0, relay: true }))
/** Long lists are easy work, so the spare goes first and saves the good model's 20 requests. */
export const LISTERS: Provider[] = [WRITERS[1], WRITERS[0], ...WRITERS.slice(2)]
type Item = { id: string }
/** The service answered, but with nothing usable. Another story may still work, so this doesn't stop the day. */
export class BadReply extends Error {}
const BAD_TRIES = 3
export interface Tools { get: typeof fetch; sleep: (ms: number) => Promise<void>; keys: Record<string, string | undefined>
  budget: Budget
  /** Good replies, by the fingerprint of exactly what was asked. */
  saved: { get(print: string): Item[] | undefined; set(print: string, replies: Item[]): unknown }
  /** The last check of a day may use the tokens held back. */
  last: boolean
  /** Services that failed in this run. They are asked last, so each question doesn't wait for them again. */
  resting?: Set<string>
  /** What each service last said about its limit for a minute, so the next request goes out when it fits. */
  pace?: Map<string, Pace>
}
interface Pace { at: number; left: number; full: number }
/** Up to half of our Groq requests were turned away for coming too fast, and each one still cost a request of the day (1 January 2027). Waiting first costs nothing. */
export function waitFor(pace: Pace | undefined, tokens: number, now: number): number {
  if (!pace) return 0
  const have = Math.min(pace.full, pace.left + ((now - pace.at) / 60_000) * pace.full)
  return Math.min(60_000, Math.max(0, Math.round(((Math.min(tokens, pace.full) - have) / pace.full) * 60_000)))
}
function paceIn(headers: Headers): Pace | undefined {
  const [left, full] = ['remaining', 'limit'].map((k) => headers.get(`x-ratelimit-${k}-tokens`)).map((v) => (v ? Number(v) : NaN))
  return left >= 0 && full > 0 ? { at: Date.now(), left, full } : undefined
}

// Letters per request. Groq's free plan allows 8,000 tokens a minute, answer included. More thinking leaves less room to answer.
const PIECE = 5000, PIECE_WHEN_THINKING = 2500
const TRIES = 6, SLOW_TRIES = 2
/** A longer wait means the day's free limit is used up, not the minute's. */
const LONGEST_WAIT = 90
/** The request never left this computer, so it can't have cost anything. */
const OFFLINE = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT'], OFFLINE_TRIES = 3
const FULL = 'our daily cap is reached. Saved replies are kept, so run it again tomorrow'

const text = { type: 'string' }
type Field = { type: string | string[]; enum?: string[]; items?: Field; properties?: Record<string, Field>; required?: string[]; additionalProperties?: boolean }
type Schema = ReturnType<typeof list>
export const list = (fields: Record<string, Field>) => ({
  type: 'object', additionalProperties: false, required: ['replies'],
  properties: { replies: { type: 'array', items: { type: 'object', additionalProperties: false, required: Object.keys(fields), properties: fields } } },
})
export const VERDICTS = list({ id: text, verdict: { type: 'string', enum: ['full', 'partly', 'no'] }, problem: text })

/** These may be empty: no problem found, no good joke, or no good story in the list. */
const MAY_BE_EMPTY = ['problem', 'why', 'scene', 'best', 'major', 'link', 'lasting']
/** Checked here too, because not every service keeps to the format, and a saved bad reply would stay. */
const fits = (reply: unknown, schema: Schema) => isLike(reply, schema.properties.replies.items)
function isLike(v: unknown, field: Field, name = ''): boolean {
  const types = [field.type].flat()
  if (v === null) return types.includes('null')
  if (Array.isArray(v)) return types.includes('array') && v.every((x) => isLike(x, field.items!, name))
  if (typeof v === 'object') return types.includes('object') && Object.entries(field.properties!).every(([key, f]) => isLike((v as Record<string, unknown>)[key], f, key))
  return typeof v === 'string' && types.includes('string') && (!field.enum || field.enum.includes(v)) && (MAY_BE_EMPTY.includes(name) || v.trim() !== '')
}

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

interface Piece { items: Item[]; schema: Schema; body: string; print: string; guess: number }
function prepare(p: Provider, instructions: string, schema: Schema, items: Item[]): Piece {
  const body = JSON.stringify({
    model: p.model, temperature: 0, max_completion_tokens: p.answer, reasoning_effort: p.effort,
    response_format: { type: 'json_schema', json_schema: { name: 'replies', strict: true, schema } },
    messages: [
      { role: 'system', content: `${instructions}\n\nThere are no files here. The packet is the next message. Reply with {"replies": [...]}, one entry per item.` },
      { role: 'user', content: JSON.stringify(items) },
    ],
  })
  // About 4 letters make a token. Counting 3 guesses a little high on purpose.
  return { items, schema, body, print: createHash('sha256').update(`${p.url}\n${body}`).digest('hex'), guess: Math.ceil(body.length / 3) + p.answer }
}

async function askOnce(p: Provider, { items, schema, body, guess }: Piece, { get, sleep, keys, budget, last: finishing, pace }: Tools): Promise<Item[]> {
  const key = keys[p.keyName]!
  let last = '', bad = 0, slow = 0
  const tries = p.relay ? 2 : TRIES
  for (let attempt = 1; attempt <= tries; attempt++) {
    if (!budget.allows(p, guess, finishing)) throw new Error(FULL)
    const early = waitFor(pace?.get(p.name), guess, Date.now())
    if (early) await sleep(early)
    let wait = 2 ** attempt, cost: number | null = guess // a lost reply may still have been counted
    try {
      const res = await get(p.url, { method: 'POST', signal: AbortSignal.timeout(p.patience * 1000), headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body }), told = paceIn(res.headers)
      if (told) pace?.set(p.name, told)
      if (res.ok) {
        const data = await res.json() as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } }
        cost = data.usage?.total_tokens ?? guess
        const { replies } = JSON.parse(data.choices?.[0]?.message?.content ?? '') as { replies: Item[] }
        // With one long job there is nothing to mix up, and writers like to invent an id. A verdict must still name its line.
        if (items.length === 1 && replies.length === 1 && !('verdict' in schema.properties.replies.items.properties)) replies[0].id = items[0].id
        const asked = new Set(items.map((i) => i.id)), got = new Set(replies.map((r) => r.id))
        if (replies.length === asked.size && got.size === asked.size && [...got].every((id) => asked.has(id)) && replies.every((r) => fits(r, schema))) return replies
        last = 'left out, repeated or misshaped some items'
        if (++bad === BAD_TRIES) break
      } else {
        const said = await res.text(), cutOff = said.includes('json_validate_failed') // it did write something, and that counts
        if ((res.status < 500 || res.status === 503) && !cutOff) cost = 0 // turned away before any work was done
        // Never print a key, even if the service repeats it back.
        last = `status ${res.status} ${said.replaceAll(key, '[key]').slice(0, 200)}`
        if (/request too large/i.test(said)) break // it can never fit, however long we wait
        if (/PerDay/.test(said)) { last = 'the free limit is used up for today'; break } // Gemini names the limit, but not in a header
        if (cutOff) bad++
        if (cutOff ? bad > 1 : res.status !== 429 && res.status < 500) break // asking again won't help
        wait = Math.max(wait, Number(res.headers.get('retry-after')) || 0)
        if (wait > LONGEST_WAIT) { last = 'the free limit is used up for now'; break }
      }
    } catch (e) {
      last = (e as Error).message.replaceAll(key, '[key]')
      if (OFFLINE.includes(((e as Error).cause as { code?: string } | undefined)?.code ?? '')) {
        last = 'no connection'
        cost = null
        if (attempt === OFFLINE_TRIES) break
      }
      if ((e as Error).name === 'TimeoutError' && ++slow === (p.relay ? 1 : SLOW_TRIES)) break
    } finally { if (cost !== null) budget.spend(p, cost) }
    if (attempt < tries) await sleep(wait * 1000)
  }
  throw bad ? new BadReply(last) : new Error(last)
}

/** The first provider that answers every item wins. Each one starts the packet from the beginning. */
export async function askAll(instructions: string, schema: Schema, items: Item[], tools: Tools, providers = PROVIDERS): Promise<{ by: string; model: string; replies: Item[] }> {
  const problems: string[] = []
  let onlyBad = providers.some((p) => tools.keys[p.keyName])
  const packetFor = (p: Provider) => pieces(items, p.effort === 'medium' ? PIECE_WHEN_THINKING : PIECE).map((piece) => prepare(p, instructions, schema, piece))
  // Someone may have finished this exact packet before. Asking another model again would be paying for a second opinion.
  for (const p of providers) {
    const done = packetFor(p).map((piece) => tools.saved.get(piece.print))
    if (done.every((d) => d !== undefined)) return { by: `${p.name} ${p.model}`, model: p.model, replies: done.flat() as Item[] }
  }
  for (const p of [...providers].sort((a, b) => Number(!!tools.resting?.has(a.name)) - Number(!!tools.resting?.has(b.name)))) {
    if (!tools.keys[p.keyName]) { problems.push(`${p.name}: no ${p.keyName} in .env.local`); continue } // says nothing about the reply itself
    try {
      const all = packetFor(p)
      const missing = all.filter((piece) => !tools.saved.get(piece.print))
      // Asked before the first piece, so tokens never go on a packet that can't be finished.
      const guess = missing.reduce((sum, m) => sum + m.guess, 0)
      if (!tools.budget.allows(p, guess, tools.last, missing.length)) {
        const most = tools.last ? 1 : 1 - HELD_BACK
        throw new Error(guess > p.dayTokens * most || missing.length > p.dayRequests * most ? 'this packet is bigger than a whole day allows. Use fewer drafts' : FULL)
      }
      const replies: Item[] = []
      for (const piece of all) {
        const answer = tools.saved.get(piece.print) ?? await askOnce(p, piece, tools)
        tools.saved.set(piece.print, answer)
        replies.push(...answer)
      }
      return { by: `${p.name} ${p.model}`, model: p.model, replies }
    } catch (e) { problems.push(`${p.name}: ${(e as Error).message}`); onlyBad &&= e instanceof BadReply; if (!(e instanceof BadReply)) tools.resting?.add(p.name) }
  }
  const why = `Nobody could answer.\n${problems.join('\n')}`
  throw onlyBad ? new BadReply(why) : new Error(why)
}

/**
 * The checker reads every line twice, the second time in the other order, and a line only counts when both answers are "full".
 * One reading sits right on the pass mark of our exam, so passing was partly luck (28 December 2026).
 * One service does both readings, because the traps only prove the model that saw them.
 */
export async function askTwice(instructions: string, schema: Schema, items: Item[], tools: Tools, providers = PROVIDERS): ReturnType<typeof askAll> {
  const first = await askAll(instructions, schema, items, tools, providers), who = providers.find((p) => p.model === first.model)!
  let second: Item[]
  try {
    second = (await askAll(`${instructions}\n\nThis is a second, separate reading.`, schema, [...items].reverse(), tools, [who])).replies
  } catch (e) {
    const rest = providers.filter((p) => p !== who && tools.keys[p.keyName])
    if (!rest.length) throw e
    return askTwice(instructions, schema, items, tools, rest)
  }
  const again = new Map(second.map((r) => [r.id, r as Item & { verdict: string }]))
  return { ...first, replies: first.replies.map((r) => ((r as Item & { verdict: string }).verdict === 'full' ? again.get(r.id)! : r)) }
}
