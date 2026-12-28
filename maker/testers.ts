import { CATEGORIES, type Accepted } from '../src/day/types'
import { clean, judge } from '../src/judge/judge'
import { askAll, BadReply, list, WRITERS, type Tools } from './ask'
import { things } from './draft'
import type { Draft } from './gate'

/**
 * Plays each question before anyone else does, so a right answer said in other words isn't refused on the day.
 * 1. Twelve made-up people type what they'd type, without our answers. Code counts who said what, and an answer many of them typed becomes easier.
 * 2. A finder looks at what we don't have, and says what fits the question.
 * 3. A rewriter says every answer in other words. Code tries each one, and adds only those the game would have refused.
 * All of it happens once, before the day opens, so nothing is asked of an AI while people play. It stays an estimate until real people play.
 */
const text = { type: 'string' }, texts = { type: 'array', items: text }
const PLAYED = list({ id: text, people: things({ who: text, answers: texts }) })
const FOUND = list({ id: text, same: things({ said: text, as: text }), more: things({ name: text, match: texts, why: text }) })
const REWORDED = list({ id: text, ways: things({ answer: text, said: texts }) })
interface Person { who: string; answers: string[] }
interface Found { same: { said: string; as: string }[]; more: { name: string; match: string[]; why: string }[] }
export interface Rules { testers: string; finder: string; rewriter: string }

/** Twelve different people never give nearly the same list. Below this share of different answers, one AI only repeated itself. */
const VARIED = 0.4, ENOUGH_TYPED = 36
/** Playing as twelve people is hard. The small backup model gave 6 different answers out of 48, so it only plays when there is no better one. */
const players = (tools: Tools) => (tools.keys[WRITERS[0].keyName] ? WRITERS.slice(0, 1) : WRITERS)

/** Fewer than this many people say too little about how common an answer is. */
const FEWEST = 8
/** The share of testers who thought of it. */
const COMMON = 0.3, UNCOMMON = 0.12
const MOST_ANSWERS = 35, MOST_NEW = 40, MOST_LETTERS = 40
/** With less than this share of the typed answers on the list, a question would feel unfair. */
export const ENOUGH = 0.6

/** Who said each listed answer, and what they said that we don't have. */
function count(q: Draft, people: Person[]) {
  const said: Record<string, number> = {}, others = new Map<string, string>()
  let typed = 0, hits = 0
  for (const p of people) {
    const mine = new Set<string>()
    for (const answer of p.answers) {
      const got = judge(answer, q)
      if (got.kind === 'empty') continue
      typed++
      if (got.kind === 'right') { hits++; mine.add(got.answer.name) } else others.set(clean(answer), answer)
    }
    for (const name of mine) said[name] = (said[name] ?? 0) + 1
  }
  return { said, others: [...others.values()].slice(0, MOST_NEW), covered: typed ? hits / typed : 0 }
}

/** Easiest first. Testers can only make an answer easier: an AI that never typed "candles" doesn't prove candles are rare. The first is always Common and the last always Rare, so every question has something easy and something to dig for. */
export function sortAnswers(accepted: Accepted[], said: Record<string, number>, people: number): Accepted[] {
  if (!accepted.some((a) => said[a.name])) return accepted
  const rank = (a: Accepted): number => {
    const share = (said[a.name] ?? 0) / people
    return Math.min(CATEGORIES.indexOf(a.category ?? 'Rare'), share >= COMMON ? 0 : share >= UNCOMMON ? 1 : 2)
  }
  return accepted.map((a) => ({ a, rank: rank(a) })).sort((x, y) => x.rank - y.rank || (said[y.a.name] ?? 0) - (said[x.a.name] ?? 0))
    .map(({ a, rank }, i) => ({ ...a, category: CATEGORIES[i === 0 ? 0 : i === accepted.length - 1 ? 2 : rank] }))
}

/** Lets the testers play one question, then adds what they found, adds other ways to say it, and sorts the answers. */
export async function widen(q: Draft, rules: Rules, check: (q: Draft) => string[], tools: Tools): Promise<Draft> {
  // The question points into its news, so everyone who plays or judges it reads both, like a real player.
  const shown = { id: q.id, ...(q.hook && { news: [q.hook.text, q.hook.scene].filter(Boolean).join(' ') }) }
  try {
    const played = await askAll(rules.testers, PLAYED, [{ ...shown, question: q.text } as { id: string }], tools, players(tools))
    const { people } = played.replies[0] as unknown as { people: Person[] }
    if (people.length < FEWEST) return q
    const typed = people.flatMap((p) => p.answers.map(clean))
    if (typed.length >= ENOUGH_TYPED && new Set(typed).size / typed.length < VARIED) {
      console.log(`${q.id}: the testers all said the same things, so what they said doesn't count`)
      return q
    }
    let best = q
    /** Kept only if every code check still passes. */
    const keep = (accepted: Accepted[]) => {
      const next = { ...best, accepted }
      if (check(next).length) return false
      best = next
      return true
    }
    const addWay = (name: string, way: string) => keep(best.accepted.map((a) => (a.name === name ? { ...a, match: [...a.match, way] } : a)))
    const isListed = (name: string) => best.accepted.some((a) => a.name === name)

    const added: string[] = [], { others } = count(q, people)
    if (others.length) {
      const asked = { ...shown, question: q.text, answers: q.accepted.map((a) => a.name), said: others }
      const { replies } = await askAll(rules.finder, FOUND, [asked as { id: string }], tools, players(tools))
      const { same, more } = replies[0] as unknown as Found
      const theirs = new Set(others.map(clean))
      for (const s of same) if (theirs.has(clean(s.said)) && isListed(s.as) && judge(s.said, best).kind !== 'right' && addWay(s.as, clean(s.said))) added.push(`${clean(s.said)} (as ${s.as})`)
      for (const m of more) {
        const match = [...new Set([m.name, ...m.match].map(clean))].filter((w) => w && judge(w, best).kind !== 'right')
        // Only what a tester really typed gets in, so the finder can't add ideas of its own.
        if (best.accepted.length >= MOST_ANSWERS || !match.some((w) => theirs.has(w))) continue
        if (keep([...best.accepted, { name: m.name, match, ...(m.why && { why: m.why }), category: 'Rare' }])) added.push(m.name)
      }
    }

    const ask = { ...shown, question: q.text, answers: best.accepted.map((a) => a.name) }
    const { replies } = await askAll(rules.rewriter, REWORDED, [ask as { id: string }], tools, players(tools))
    const reworded = { tried: 0, added: [] as string[] }
    for (const { answer, said } of (replies[0] as unknown as { ways: { answer: string; said: string[] }[] }).ways) {
      if (!isListed(answer)) continue
      for (const way of new Set(said.map(clean))) {
        if (!way || way.length > MOST_LETTERS) continue
        reworded.tried++
        if (judge(way, best).kind !== 'right' && addWay(answer, way)) reworded.added.push(`${way} (as ${answer})`)
      }
    }
    const now = count(best, people)
    return { ...best, accepted: sortAnswers(best.accepted, now.said, people.length), testers: { people: people.length, said: now.said, added, missed: now.others, covered: now.covered, reworded } }
  } catch (e) { if (e instanceof BadReply) return q; throw e } // a limit or a lost connection still stops the run, so it can go on later
}
