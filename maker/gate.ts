import { BANNED } from '../src/day/banned'
import type { Question } from '../src/day/types'
import { isOpenDay, questionProblems } from '../src/day/validateDay'
import { clean, judge } from '../src/judge/judge'
import { SAD } from './collect'
import { isOfficial, plain } from './page'

/** How long the story stays good, in days. */
export const FRESH = { news: 7, price: 7, law: 90, big: 365, always: Infinity } as const
export type Draft = Question & { kind: keyof typeof FRESH; /** Other jokes for the line under each answer, for Parth to pick from. */ jokes?: string[]; /** The models that wrote it. Empty when a person or Claude did. */ writers?: string[]
  /** What the testers typed. Missing when none played. */ testers?: { people: number; said: Record<string, number>; added: string[]; /** What they typed that isn't on the list. */ missed: string[]; /** The share of all they typed that counts. */ covered: number; /** Other ways to say the answers: how many were tried, and which ones we would have refused before this. */ reworded: { tried: number; added: string[] }; /** Listed answers the strict judge threw out. */ dropped?: string[] } }
export interface SavedPage { url: string; posted: string | null; text: string }
export interface PastDay { date: string; urls: string[]; texts: string[]; /** What each question was about. */ titles?: string[] }

/** The page the question comes from. */
export const mainUrl = (q: Question): string => (q.hook?.source ?? q.accepted[0].sources?.[0] ?? q.factSource).url

/** Every line a player is told as fact, with the quotes meant to prove it. An everyday answer and its joke claim nothing, so they aren't here. */
export function claims(q: Question): { where: string; text: string; quotes: string[]; urls: string[] }[] {
  const from = (where: string, text: string, sources: { quote: string; url: string }[]) => ({ where, text, quotes: sources.map((s) => s.quote), urls: sources.map((s) => s.url) })
  return [
    ...(q.hook ? [from('news', q.hook.text, [q.hook.source])] : []),
    from('fact', q.fact, [q.factSource]),
    ...q.story.map((l, i) => from(`story ${i + 1}`, l.text, [l.source])),
    ...q.accepted.flatMap((a) => (a.sources ? [from(`answer "${a.name}"`, a.why ?? '', a.sources)] : [])),
    ...q.wrong.map((w) => from(`known wrong "${w.match[0]}"`, w.why, w.sources)),
  ]
}

const numbers = (text: string): string[] => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ''))
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** Everything code can prove wrong with one drafted question. */
export function checkDraft(q: Draft, { pages, past, date }: { pages: SavedPage[]; past: PastDay[]; date: string }): string[] {
  const shape = questionProblems(q as unknown as Record<string, unknown>, q.id ?? 'a draft', isOpenDay(date))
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

  const shown = [q.text, q.hook?.scene ?? '', ...(q.jokes ?? []), ...claims(q).map((c) => c.text), ...q.accepted.flatMap((a) => [a.name, a.why ?? '']), ...(q.near ?? []).map((n) => n.hint),
    ...[q.factSource, ...q.story.map((l) => l.source), ...[...q.accepted, ...q.wrong].flatMap((a) => a.sources ?? [])].map((s) => s.title)]
  for (const line of shown) if (BANNED.test(line)) out.push(`names a political figure or party: "${line}"`)

  const limit = FRESH[q.kind]
  const main = saved.get(mainUrl(q))
  if (Number.isFinite(limit) && main) {
    const age = main.posted ? days(main.posted, date) : null
    if (age === null) out.push(`the main page has no date, so "${q.kind}" can't be checked`)
    else if (age > limit) out.push(`the story is ${age} days old, and "${q.kind}" allows ${limit}`)
  }
  if (q.kind === 'big') {
    if (!q.hook?.when) out.push('older news must say when it happened')
    const fresh = [q.hook?.text ?? '', q.text, q.fact, ...q.story.map((l) => l.text)].map((l) => /\b(today|yesterday|tomorrow|tonight|this week|right now|just)\b/i.exec(l)?.[0]).find(Boolean)
    if (fresh) out.push(`this is older news, so it may not say "${fresh}"`)
  }

  const mine = new Set([mainUrl(q), ...q.accepted.flatMap((a) => (a.sources ?? []).map((s) => s.url))])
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
  // Players ask "away from what?" when a question points at something it doesn't name.
  const vague = q.hook && /\b(?:it|there|then|they|them)\b/i.exec(q.text)?.[0]
  if (vague) out.push(`text: "${vague}" is not clear. Name the thing instead: "${q.text}"`)
  // A wish or an action has no end, so no list can be fair to it. Parth lost right answers to both on 28 December 2026.
  const endless = q.hook && q.writers?.length && /\b(wish|want|would you|you would|you['’]d|feel|say|way to)\b/i.exec(q.text)?.[0]
  if (endless) out.push(`text: "${endless}" lets anything be an answer. Ask for things in one place or of one kind: "${q.text}"`)
  // Nobody checks the jokes on everyday answers, so they may not hold anything that looks like a fact.
  if (/\d/.test(q.hook?.scene ?? '')) out.push(`the light line may not hold a number: "${q.hook!.scene}"`)
  if (q.hook && q.writers?.length) for (const a of q.accepted) if (/\d/.test(a.why ?? '')) out.push(`answer "${a.name}": a joke may not hold a number: "${a.why}"`)
  // A headline can hide a sad story, so the finished question is read too. A person decides this alone.
  const sad = q.writers?.length ? shown.map((t) => SAD.exec(t)?.[0]).find(Boolean) : undefined
  if (sad) out.push(`"${sad}" sounds like a sad story, and the game never jokes about those. Use another story`)
  for (const m of phrases) if (!choices && says(q.text, m)) out.push(`"${m}" gives away the answer in the question`)
  return out
}
