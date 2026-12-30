import { PIECES } from '../src/day/types'
import { askAll, BadReply, LISTERS, list, PROVIDERS, type Tools } from './ask'
import { random, shuffle } from './packet'
import { plain } from './page'
import type { Draft } from './story'
import type { Article } from './wiki'

/**
 * Plays each story before a person does.
 * 1. Four made-up players who know nothing get the shuffled cards. They say which cards aren't clear. If they all get every card right, the story is too obvious.
 * 2. One reader gets the cards and the article. If it can't find our order, the order isn't settled by the facts, and the story is dropped.
 * All of it is an estimate until real people play.
 */
export const PLAYERS = [
  'a 15-year-old who lives on short videos and never reads the news',
  'a 21-year-old student who follows cricket and films, nothing else',
  'a 32-year-old office worker who reads only headlines, and whose English is simple',
  'a 45-year-old shop owner who knows no internet words and finds foreign names hard',
]
const L = 'ABCDEF', text = { type: 'string' }, texts = { type: 'array', items: text }
const PLAYED = list({ id: text, order: texts, unclear: texts, tell: { type: 'string', enum: ['yes', 'no'] } }), READ = list({ id: text, order: texts })
const BLIND = `You play an ordering game as the person in "you are". You know nothing about these stories. Use only the premise and the words on the cards.
order: the six letters, from what happened first to what happened last. Play honestly, as this person would.
unclear: every card where this person must ask "what?", "who?" or "which one?" because a needed word is missing or could mean two things. Write "LETTER: the question". Leave out plain curiosity. Everyone in India knows the Parliament, Lok Sabha, Rajya Sabha, Supreme Court, President, Prime Minister, Reserve Bank and the states, so never ask what those are. A person who isn't famous must be explained by the card. Empty list if all are clear.
tell: "yes" only if this person would really tell a friend this story today. Most stories are "no".`
const OPEN = `Each item has a question, six shuffled events and the parts of an article they come from. Work out from the article the order in which the events happened. order: the six letters, first to last. If the article doesn't settle the place of an event, or two events could swap, put "?" as the first entry.`

/** A question everyone in India can answer. "Which" is a fair question unless the card says India. */
const everyoneKnows = (question: string, card: string): boolean => {
  const m = /^(what|who|which)(?:(?:'s| is| are))?(?: the)?(?: indian)? (?:parliament|lok sabha|rajya sabha|supreme court|president(?: murmu)?|prime minister(?: modi)?|reserve bank|rbi)(?: of india)?\W*$/i.exec(question.trim())
  return !!m && (m[1].toLowerCase() !== 'which' || /\bindian?\b/i.test(card))
}

export interface Played { ok: boolean; why: string; /** Cards put in their right place by the four blind players, out of 24. */ easy: number; /** How many of the four would tell a friend. */ tell: number; unclear: string[] }
type Said = { id: string; order: string[]; unclear?: string[]; tell?: string }
const isOrder = (o: string[]) => o.length === PIECES && new Set(o.map((x) => x[0])).size === PIECES && o.every((x) => L.includes(x[0]))
/** The parts of the article around the quotes, in the article's own order. */
function around({ text: page }: Article, s: Draft): string {
  const all = plain(page), at = s.steps.map((x) => all.toLowerCase().indexOf(plain(x.quote ?? '').toLowerCase())).filter((n) => n >= 0).sort((a, b) => a - b)
  const parts: [number, number][] = []
  for (const n of at) { const last = parts[parts.length - 1]; if (last && n - 300 <= last[1]) last[1] = n + 700; else parts.push([Math.max(0, n - 300), n + 700]) }
  return parts.map(([a, b]) => all.slice(a, b)).join(' … ').slice(0, 7000)
}

/** Null when nobody could play it. Then the story waits, because a story nobody tested is never used. */
export async function playStory(s: Draft, from: Article, seed: number, tools: Tools): Promise<Played | null> {
  const next = random(seed), deal = () => shuffle([0, 1, 2, 3, 4, 5], next)
  const cards = (d: number[]) => d.map((v, k) => `${L[k]}. ${s.steps[v].card}`)
  const hands = PLAYERS.map(deal), open = deal()
  try {
    const blind = (await askAll(BLIND, PLAYED, PLAYERS.map((who, i) => ({ id: `p${i + 1}`, 'you are': who, question: s.question, premise: s.premise, cards: cards(hands[i]) })), tools, LISTERS)).replies as unknown as Said[]
    const good = blind.filter((r) => isOrder(r.order))
    if (good.length < 3) return null
    const hand = (id: string) => hands[+id.slice(1) - 1]
    const easy = good.reduce((sum, r) => sum + r.order.filter((x, k) => hand(r.id)[L.indexOf(x[0])] === k).length, 0)
    const tell = good.filter((r) => r.tell === 'yes').length
    // A card counts as unclear when two people ask about it. One person alone may only be curious.
    const asked = new Map<number, string[]>()
    for (const r of good) for (const line of r.unclear ?? []) { const v = hand(r.id)[L.indexOf(line.trim()[0])]; const q = line.slice(2).trim(); if (v !== undefined && !everyoneKnows(q, s.steps[v].card)) asked.set(v, [...(asked.get(v) ?? []), q]) }
    const unclear = [...asked].filter(([, q]) => q.length > 1).map(([v, q]) => `step ${v + 1} "${s.steps[v].card}" is not clear on its own. Players ask: ${q.join(' / ')}`)
    if (easy === good.length * PIECES) return { ok: false, why: 'every blind player got all six right, so it is too obvious. Choose steps that make a wrong order tempting', easy, tell, unclear }
    if (unclear.length) return { ok: false, why: 'cards are not clear', easy, tell, unclear }
    const readers = PROVIDERS.filter((p) => p.model !== s.writer)
    const [reader] = (await askAll(OPEN, READ, [{ id: 'open', question: s.question, cards: cards(open), article: around(from, s) } as { id: string }], tools, readers)).replies as unknown as Said[]
    const right = isOrder(reader.order) && reader.order.every((x, k) => open[L.indexOf(x[0])] === k)
    return right ? { ok: true, why: '', easy, tell, unclear } : { ok: false, why: "a reader with the article put the steps in another order, so the article doesn't settle it", easy, tell, unclear }
  } catch (e) { if (e instanceof BadReply) return null; throw e }
}
