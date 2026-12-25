import { BANNED } from '../src/day/banned'
import type { Question } from '../src/day/types'
import { questionProblems } from '../src/day/validateDay'
import { clean, judge } from '../src/judge/judge'
import { SAD } from './collect'
import { isOfficial, plain } from './page'

/** How long the story stays good, in days. */
export const FRESH = { news: 7, price: 7, law: 90, always: Infinity } as const
export type Draft = Question & { kind: keyof typeof FRESH; /** Other jokes for the line under each answer, for Parth to pick from. */ jokes?: string[]; /** The models that wrote it. Empty when a person or Claude did. */ writers?: string[] }
export interface SavedPage { url: string; posted: string | null; text: string }
export interface PastDay { date: string; urls: string[]; texts: string[] }

/** Every line a player is told as fact, with the quotes meant to prove it. */
export function claims(q: Question): { where: string; text: string; quotes: string[]; urls: string[] }[] {
  const from = (where: string, text: string, sources: { quote: string; url: string }[]) => ({ where, text, quotes: sources.map((s) => s.quote), urls: sources.map((s) => s.url) })
  return [
    from('fact', q.fact, [q.factSource]),
    ...q.story.map((l, i) => from(`story ${i + 1}`, l.text, [l.source])),
    ...q.accepted.map((a) => from(`answer "${a.name}"`, a.why, a.sources)),
    ...q.wrong.map((w) => from(`known wrong "${w.match[0]}"`, w.why, w.sources)),
  ]
}

const numbers = (text: string): string[] => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ''))
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** Everything code can prove wrong with one drafted question. */
export function checkDraft(q: Draft, { pages, past, date }: { pages: SavedPage[]; past: PastDay[]; date: string }): string[] {
  const shape = questionProblems(q as unknown as Record<string, unknown>, q.id ?? 'a draft')
  if (!(q.kind in FRESH)) shape.push(`kind must be one of ${Object.keys(FRESH).join(', ')}`)
  if (shape.length > 0) return shape // the checks below need a whole question

  const out: string[] = []
  const saved = new Map(pages.map((p) => [p.url, p]))
  for (const c of claims(q)) {
    c.urls.forEach((url, i) => {
      const page = saved.get(url), quote = plain(c.quotes[i])
      if (!isOfficial(url)) out.push(`${c.where}: not an official site: ${url}`)
      if (!page) out.push(`${c.where}: page not saved: ${url}`)
      else if (!page.text.includes(quote)) out.push(`${c.where}: quote is not on the page: "${quote}"`)
      if (quote.split(' ').length < 4) out.push(`${c.where}: quote is too short to prove anything: "${quote}"`)
    })
    const proved = new Set(numbers(c.quotes.join(' ')))
    for (const n of numbers(c.text)) if (!proved.has(n)) out.push(`${c.where}: the number ${n} is not in its quote`)
  }

  const shown = [q.text, q.freeHint, ...q.hints, ...(q.jokes ?? []), ...claims(q).map((c) => c.text), ...q.accepted.map((a) => a.name),
    ...[q.factSource, ...q.story.map((l) => l.source), ...[...q.accepted, ...q.wrong].flatMap((a) => a.sources)].map((s) => s.title)]
  for (const line of shown) if (BANNED.test(line)) out.push(`names a political figure or party: "${line}"`)

  const limit = FRESH[q.kind]
  const main = saved.get(q.accepted[0].sources[0].url)
  if (Number.isFinite(limit) && main) {
    const age = main.posted ? days(main.posted, date) : null
    if (age === null) out.push(`the main page has no date, so "${q.kind}" can't be checked`)
    else if (age > limit) out.push(`the story is ${age} days old, and "${q.kind}" allows ${limit}`)
  }

  const mine = new Set(q.accepted.flatMap((a) => a.sources.map((s) => s.url)))
  for (const p of past) {
    if (p.texts.some((t) => clean(t) === clean(q.text))) out.push(`the same question was in ${p.date}`)
    const age = days(p.date, date)
    if (age >= 0 && age <= 30 && p.urls.some((u) => mine.has(u))) out.push(`this story was used on ${p.date}`)
  }

  for (const a of q.accepted) for (const m of a.match) {
    const got = judge(m, q)
    if (got.kind !== 'right' || got.answer !== a) out.push(`typing "${m}" does not reach "${a.name}"`)
  }
  for (const w of q.wrong) for (const m of w.match) {
    const got = judge(m, q)
    if (got.kind !== 'wrong' || got.answer !== w) out.push(`typing "${m}" does not reach its known-wrong answer`)
  }
  // A question may list its choices, but only if a wrong choice is listed too.
  const says = (text: string, phrase: string) => ` ${clean(text)} `.includes(` ${clean(phrase)} `)
  const phrases = q.accepted.flatMap((a) => a.match)
  const choices = q.wrong.some((w) => w.match.some((m) => says(q.text, m)))
  // A headline can hide a sad story, so the finished question is read too. A person decides this alone.
  const sad = q.writers?.length ? shown.map((t) => SAD.exec(t)?.[0]).find(Boolean) : undefined
  if (sad) out.push(`"${sad}" sounds like a sad story, and the game never jokes about those. Use another story`)
  // Paid hints get easier, but a free model likes to simply say it: "It is 20,000." A person may get close on purpose.
  for (const m of phrases) if (says(q.freeHint, m) || (q.writers?.length && q.hints.some((h) => says(h, m))) || (!choices && says(q.text, m))) out.push(`"${m}" gives away the answer in the question or a hint`)
  return out
}
