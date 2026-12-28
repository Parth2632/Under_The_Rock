import { CATEGORIES, type Accepted } from '../src/day/types'
import { clean, judge } from '../src/judge/judge'
import { BANNED } from '../src/day/banned'
import { askAll, BadReply, LISTERS, list, PROVIDERS, type Tools } from './ask'
import { CARE, SAD } from './collect'
import { things } from './draft'
import type { Draft } from './gate'

/**
 * Plays each question before anyone else does, so a right answer said in other words isn't refused on the day.
 * 1. Twelve made-up people type what they'd type, without our answers. Code counts who said what, and an answer many of them typed becomes easier.
 * 2. A finder looks at what we don't have, and says what fits the question.
 * 3. A rewriter says every answer in other words. Code tries each one, and adds only those the game would have refused.
 * 4. A lister writes down about 100 more right answers, which count but aren't shown.
 * 5. Twelve new people play, who had no part in the list. A strict judge then goes through every answer and theirs: what doesn't fit goes out,
 *    and their fair answers we didn't have say how fair the list really is. Then those are added too.
 * All of it happens once, before the day opens, so an AI is hardly ever needed while people play. It stays an estimate until real people play.
 */
const text = { type: 'string' }, texts = { type: 'array', items: text }
const PLAYED = list({ id: text, people: things({ who: text, answers: texts }) })
const FOUND = list({ id: text, same: things({ said: text, as: text }), more: things({ name: text, match: texts, why: text }) })
const REWORDED = list({ id: text, ways: things({ answer: text, said: texts }) })
const MORE = list({ id: text, kinds: things({ kind: text, uncommon: texts, rare: texts }) })
const OUT = list({ id: text, out: texts })
interface Person { who: string; answers: string[] }
interface Found { same: { said: string; as: string }[]; more: { name: string; match: string[]; why: string }[] }
export interface Rules { testers: string; finder: string; rewriter: string; spread: string; fits: string }

/** Twelve different people never give nearly the same list. Below this share of different answers, one AI only repeated itself. */
const VARIED = 0.4, ENOUGH_TYPED = 36
/** Playing as twelve people is hard. The small Groq model gave 6 different answers out of 48, so it only plays when there is no better one. */
const players = (tools: Tools) => (tools.keys[LISTERS[0].keyName] ? LISTERS.slice(0, 2) : LISTERS)

/** Fewer than this many people say too little about how common an answer is. */
const FEWEST = 8
/** The share of testers who thought of it. */
const COMMON = 0.3, UNCOMMON = 0.12
const MOST_ANSWERS = 35, MOST_NEW = 40, MOST_LETTERS = 40
/** Of the fair answers that new people typed, the share we had before theirs were added. Real questions gave 0.70 to 0.98 on 28 December 2026. Below this, a question has no end and would feel unfair. */
export const ENOUGH = 0.7
/** Answers that fit no question. A judge that lets most of them through wasn't reading, so nothing it said counts. */
const PLANTED = ['photosynthesis homework', 'square root of nine', 'last tuesday', 'the letter q', 'tax form 16']
/** On 107 answers with known verdicts (28 December 2026), Gemini's spare lost 0 of 58 fair ones and kept 2 of 49 bad ones. Groq's big model lost 9, its small one 15, and Qwen kept 11 bad ones. */
const JUDGES = [...LISTERS.slice(0, 2), PROVIDERS[0]]
const MOST_MORE = 150, MOST_SAME = 5
/** Not an answer to anything, whatever a judge says. */
const FILLER = /^(nothing|anything|something|everything|idk|dunno|na|no idea|lol|bruh|fml|wtf|xyz)\b/
/** How many questions may share a request. Playing as 12 people and writing a long list both get lazy when they do. */
export const sharing = (rules: Rules) => (job: string) => (job.startsWith(rules.testers) || job === rules.spread ? 1 : 4)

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
export async function widen(q: Draft, rules: Rules, check: (q: Draft) => string[], tools: Tools, ask = askAll): Promise<Draft> {
  // The question points into its news, so everyone who plays or judges it reads both, like a real player.
  const shown = { id: q.id, ...(q.hook && { news: [q.hook.text, q.hook.scene].filter(Boolean).join(' ') }) }
  try {
    const played = await ask(rules.testers, PLAYED, [{ ...shown, question: q.text } as { id: string }], tools, players(tools))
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
      const { replies } = await ask(rules.finder, FOUND, [asked as { id: string }], tools, LISTERS)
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

    /** Adds the long list, lets new people play, and has every answer judged. */
    const stretch = async () => {
      const listed = best.accepted.map((a) => a.name)
      const { replies } = await ask(rules.spread, MORE, [{ ...shown, question: q.text, listed } as { id: string }], tools, LISTERS)
      const { kinds } = replies[0] as unknown as { kinds: { uncommon: string[]; rare: string[] }[] }
      const wide = new Set((q.near ?? []).flatMap((n) => n.match.map(clean)))
      const more = new Map<string, 'Uncommon' | 'Rare'>()
      const used = new Map<string, number>()
      const add = (said: string, category: 'Uncommon' | 'Rare') => {
        const word = clean(said).replace(/^(a|an|the|my|mera|meri|mere) /, '')
        if (!word || word.length > MOST_LETTERS || FILLER.test(word) || wide.has(word) || more.size >= MOST_MORE || [SAD, CARE, BANNED].some((r) => r.test(word)) || judge(word, best).kind === 'right') return
        if (!more.has(word)) more.set(word, category)
      }
      for (const [w, c] of kinds.flatMap((k) => [...k.uncommon.map((w) => [w, 'Uncommon'] as const), ...k.rare.map((w) => [w, 'Rare'] as const)])) {
        const words = clean(w).split(' ')
        if (words.some((x) => (used.get(x) ?? 0) >= MOST_SAME)) continue // "lunar hill", "lunar path", "lunar mark": it ran out of ideas
        for (const x of words) if (x.length > 3) used.set(x, (used.get(x) ?? 0) + 1)
        add(w, c)
      }

      const second = await ask(`${rules.testers}\n\nThis is a second group: 12 other people of the same ages, with other lives.`, PLAYED, [{ ...shown, question: q.text } as { id: string }], tools, players(tools))
      const typed = (second.replies[0] as unknown as { people: Person[] }).people.flatMap((p) => p.answers).filter((a) => clean(a))
      const long = (): Draft => ({ ...best, also: { Uncommon: [...more].filter(([, c]) => c === 'Uncommon').map(([w]) => w), Rare: [...more].filter(([, c]) => c === 'Rare').map(([w]) => w) } })
      const before = long(), theirs = typed.filter((a) => judge(a, before).kind !== 'right').map(clean)

      const all = [...new Set([...listed, ...more.keys(), ...theirs, ...PLANTED])].sort((a, b) => (clean(a) < clean(b) ? -1 : 1))
      const judged = await ask(rules.fits, OUT, [{ ...shown, question: q.text, answers: all.map((a, i) => `${i + 1}. ${a}`) } as { id: string }], tools, JUDGES)
      const out = new Set((judged.replies[0] as unknown as { out: string[] }).out.map((n) => all[parseInt(n, 10) - 1]).filter(Boolean))
      if (PLANTED.filter((p) => out.has(p)).length < PLANTED.length - 1) { console.log(`${q.id}: the last judge let nonsense through, so the long list is left out`); return { spoken: 0, hits: 0, fair: 0, dropped: [] } }

      const dropped: string[] = []
      for (const w of [...more.keys()]) if (out.has(w)) more.delete(w)
      for (const name of listed) {
        if (!out.has(name)) continue
        // A question needs enough answers to show, so when it has none to spare, one from the long list takes the empty place.
        const rest = best.accepted.filter((a) => a.name !== name), [next] = more
        if (keep(rest)) dropped.push(name)
        else if (next && keep([...rest, { name: next[0][0].toUpperCase() + next[0].slice(1), match: [next[0]], category: next[1] }])) { more.delete(next[0]); dropped.push(name) }
      }
      const now = long(), missed = new Set(theirs.filter((w) => !out.has(w)))
      const hits = typed.filter((a) => judge(a, now).kind === 'right').length, fair = typed.filter((a) => missed.has(clean(a))).length
      for (const w of theirs) if (!out.has(w)) add(w, 'Uncommon')
      const full = long()
      if (!check(full).length) best = full
      return { spoken: typed.length, hits, fair, dropped }
    }

    const { replies } = await ask(rules.rewriter, REWORDED, [{ ...shown, question: q.text, answers: best.accepted.map((a) => a.name) } as { id: string }], tools, LISTERS)
    const reworded = { tried: 0, added: [] as string[] }
    for (const { answer, said } of (replies[0] as unknown as { ways: { answer: string; said: string[] }[] }).ways) {
      if (!isListed(answer)) continue
      for (const way of new Set(said.map(clean))) {
        if (!way || way.length > MOST_LETTERS) continue
        reworded.tried++
        if (judge(way, best).kind !== 'right' && addWay(answer, way)) reworded.added.push(`${way} (as ${answer})`)
      }
    }
    const { spoken, hits, fair, dropped } = await stretch()
    const now = count(best, people)
    return { ...best, accepted: sortAnswers(best.accepted, now.said, people.length), testers: { people: people.length, said: now.said, added, missed: now.others, covered: spoken ? hits / (hits + fair || 1) : now.covered, reworded, dropped } }
  } catch (e) { if (e instanceof BadReply) return q; throw e } // a limit or a lost connection still stops the run, so it can go on later
}
