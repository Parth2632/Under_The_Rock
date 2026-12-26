import { CATEGORIES, type Accepted, type Category } from '../src/day/types'
import { clean, judge } from '../src/judge/judge'
import { askAll, BadReply, list, WRITERS, type Tools } from './ask'
import { answerFrom, bestPart, things } from './draft'
import type { Draft, SavedPage } from './gate'

/**
 * Plays each question before anyone else does. Twelve made-up people type what they'd type, without the page or our answers.
 * Code counts who said what, so the category is a count and not an opinion. It stays an estimate until real people play.
 * A new answer gets in only with a quote that is really on the saved page, and then the line checker reads it like any other.
 */
const text = { type: 'string' }, texts = { type: 'array', items: text }
const PLAYED = list({ id: text, people: things({ who: text, answers: texts }) })
const FOUND = list({ id: text, same: things({ said: text, as: text }), more: things({ name: text, match: texts, why: text, quote: text }) })
interface Person { who: string; answers: string[] }
interface Found { same: { said: string; as: string }[]; more: { name: string; match: string[]; why: string; quote: string }[] }

/** Fewer than this many people say too little about how common an answer is. */
const FEWEST = 8
/** The share of testers who thought of it. */
const COMMON = 0.4, UNCOMMON = 0.15
const MOST_ANSWERS = 10, MOST_NEW = 20

/** A real quote can still be about something else, so it must hold a word of the answer. */
const mentions = (m: Found['more'][number]) => [m.name, ...m.match].flatMap((x) => clean(x).split(' ')).some((w) => w.length > 2 && ` ${clean(m.quote)}`.includes(` ${w}`))

/** Who said each listed answer, and what they said that we don't have. */
function count(q: Draft, people: Person[]) {
  const said: Record<string, number> = {}, others = new Map<string, string>()
  for (const p of people) {
    const mine = new Set<string>()
    for (const typed of p.answers) {
      const got = judge(typed, q)
      if (got.kind === 'right') mine.add(got.answer.name)
      else if (got.kind !== 'wrong') others.set(clean(typed), typed)
    }
    for (const name of mine) said[name] = (said[name] ?? 0) + 1
  }
  return { said, others: [...others.values()].slice(0, MOST_NEW) }
}

/** Easiest first. The best known one is always Common, so every question has an answer most people can reach. */
export function sortAnswers(accepted: Accepted[], said: Record<string, number>, people: number): Accepted[] {
  if (!accepted.some((a) => said[a.name])) return accepted
  const category = (a: Accepted, i: number): Category => {
    const share = (said[a.name] ?? 0) / people
    return CATEGORIES[i === 0 || share >= COMMON ? 0 : share >= UNCOMMON ? 1 : 2]
  }
  return [...accepted].sort((a, b) => (said[b.name] ?? 0) - (said[a.name] ?? 0)).map((a, i) => ({ ...a, category: category(a, i) }))
}

/** Lets the testers play one question, then adds what they found and sorts the answers. */
export async function widen(q: Draft, page: SavedPage, rules: { testers: string; finder: string }, check: (q: Draft) => string[], tools: Tools): Promise<Draft> {
  try {
    const played = await askAll(rules.testers, PLAYED, [{ id: q.id, question: q.text } as { id: string }], tools, WRITERS)
    const { people } = played.replies[0] as unknown as { people: Person[] }
    if (people.length < FEWEST) return q
    const { others } = count(q, people)
    let best = q
    const added: string[] = []
    if (others.length) {
      const asked = { id: q.id, question: q.text, answers: q.accepted.map((a) => a.name), said: others, page: bestPart(page.text) }
      const { replies, model } = await askAll(rules.finder, FOUND, [asked as { id: string }], tools, WRITERS)
      const { same, more } = replies[0] as unknown as Found
      /** Kept only if every code check still passes. */
      const keep = (accepted: Accepted[], what: string) => {
        const next = { ...best, accepted }
        if (check(next).length) return
        best = next
        added.push(what)
      }
      const typed = new Set(others.map(clean))
      for (const s of same) if (typed.has(clean(s.said)) && best.accepted.some((a) => a.name === s.as)) {
        keep(best.accepted.map((a) => (a.name === s.as ? { ...a, match: [...a.match, clean(s.said)] } : a)), `${clean(s.said)} (as ${s.as})`)
      }
      const start = { url: page.url, title: q.factSource.title }
      for (const m of more) if (best.accepted.length < MOST_ANSWERS && mentions(m)) keep([...best.accepted, answerFrom({ ...m, category: 'Rare' }, start, page.text)], m.name)
      if (added.length) best = { ...best, writers: [...new Set([...(q.writers ?? []), model])] } // so it never checks its own answers
    }
    const now = count(best, people)
    return { ...best, accepted: sortAnswers(best.accepted, now.said, people.length), testers: { people: people.length, said: now.said, added, unproved: now.others } }
  } catch (e) { if (e instanceof BadReply) return q; throw e } // a limit or a lost connection still stops the run, so it can go on later
}

/** The question without these answers, or null when too few are left. */
export function dropAnswers(q: Draft, names: string[], fewest: number): Draft | null {
  const left = q.accepted.filter((a) => !names.includes(a.name))
  if (left.length < fewest || left.length === q.accepted.length) return null
  return { ...q, accepted: sortAnswers(left, q.testers?.said ?? {}, q.testers?.people ?? 1) }
}
