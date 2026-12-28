import { CATEGORIES, HIT_STYLES, PICTURES, PROOF_LABELS, TOPICS } from './types'

// A day comes from a JSON file, so nothing about its shape can be trusted yet.
type Unknown = Record<string, unknown>

const asObject = (v: unknown): Unknown => (typeof v === 'object' && v !== null ? (v as Unknown) : {})
const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const hasText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** From this day, news starts a question and everyday life answers it. The days online before that stay as they are. */
export const isOpenDay = (date: string): boolean => date >= '2026-12-28'
/** People type all sorts of things, so a short list feels unfair. */
export const MIN_ANSWERS = 12

/** The site name of an https link, or null for anything else. */
function httpsSite(url: unknown): string | null {
  if (!hasText(url)) return null
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'https:' ? hostname.replace(/^www\./, '') : null
  } catch { return null } // URL.canParse is missing on older phones
}

function phrases(answer: Unknown): string[] {
  return asList(answer.match).filter(hasText).map((p) => p.trim().toLowerCase())
}

function sourceProblems(source: unknown, where: string): string[] {
  const s = asObject(source)
  const problems: string[] = []
  if (!hasText(s.title)) problems.push(`${where}: a source has no title`)
  if (!hasText(s.quote)) problems.push(`${where}: a source has no quote`)
  if (!httpsSite(s.url)) problems.push(`${where}: a source link must start with https://`)
  return problems
}

/** Checks shared by accepted and known-wrong answers: phrases, a reason and proof. */
function answerProblems(answer: Unknown, where: string): string[] {
  const problems: string[] = []
  if (phrases(answer).length === 0) problems.push(`${where}: no phrases to match`)
  if (!hasText(answer.why)) problems.push(`${where}: no reason given`)

  const sources = asList(answer.sources)
  if (sources.length === 0) problems.push(`${where}: no source`)
  return [...problems, ...sources.flatMap((s) => sourceProblems(s, where))]
}

/** Everything wrong with one question, before its sources are opened. */
export function questionProblems(q: Unknown, where: string, isOpen = false): string[] {
  const problems: string[] = []
  for (const field of ['id', 'text', 'fact']) {
    if (!hasText(q[field])) problems.push(`${where}: ${field} is missing`)
  }
  if (!HIT_STYLES.includes(q.style as never)) problems.push(`${where}: unknown hit style`)
  if (!PICTURES.includes(q.picture as never)) problems.push(`${where}: unknown picture`)

  problems.push(...sourceProblems(q.factSource, `${where}, fact`))

  const story = asList(q.story).map(asObject)
  if (story.length < 2) problems.push(`${where}, story: needs at least 2 lines`)
  story.forEach((line, i) => {
    if (!hasText(line.text)) problems.push(`${where}, story ${i + 1}: no text`)
    problems.push(...sourceProblems(line.source, `${where}, story ${i + 1}`))
  })

  const everyday = q.hook !== undefined
  if (everyday) {
    const hook = asObject(q.hook)
    if (!hasText(hook.text)) problems.push(`${where}, news: no text`)
    if (hook.scene !== undefined && !hasText(hook.scene)) problems.push(`${where}, news: the light line is empty`)
    if (hook.when !== undefined && !(typeof hook.when === 'string' && /^\d{1,2} [A-Z][a-z]+ \d{4}$/.test(hook.when))) problems.push(`${where}, news: the date is not like "12 November 2026"`)
    problems.push(...sourceProblems(hook.source, `${where}, news`))
  } else if (isOpen) problems.push(`${where}: no line of news to start it`)

  const accepted = asList(q.accepted).map(asObject)
  const wrong = asList(q.wrong).map(asObject)
  if (accepted.length === 0) problems.push(`${where}: no accepted answer`)
  else if (isOpen && accepted.length < MIN_ANSWERS) problems.push(`${where}: needs at least ${MIN_ANSWERS} right answers, found ${accepted.length}`)
  if (isOpen) for (const c of ['Common', 'Rare']) if (!accepted.some((a) => a.category === c)) problems.push(`${where}: no ${c} answer`)
  const sorted = isOpen || everyday || accepted.some((a) => a.category !== undefined)

  accepted.forEach((a, i) => {
    const here = `${where}, accepted ${i + 1}`
    if (!hasText(a.name)) problems.push(`${here}: no name`)
    const claims = !everyday || a.sources !== undefined
    if (claims && !PROOF_LABELS.includes(a.proof as never)) problems.push(`${here}: unknown proof label`)
    if (sorted && a.category === undefined) problems.push(`${here}: no category`)
    else if (a.category !== undefined && !CATEGORIES.includes(a.category as never)) problems.push(`${here}: unknown category`)
    problems.push(...(claims ? answerProblems(a, here) : phrases(a).length === 0 ? [`${here}: no phrases to match`] : []))
    const sites = new Set(asList(a.sources).map((s) => httpsSite(asObject(s).url)).filter(Boolean))
    if (a.proof === 'Reported by 2 or more' && sites.size < 2) {
      problems.push(`${here}: "Reported by 2 or more" needs 2 different sites`)
    }
  })
  wrong.forEach((w, i) => problems.push(...answerProblems(w, `${where}, wrong ${i + 1}`)))

  for (const n of asList(q.near).map(asObject)) if (phrases(n).length === 0 || !hasText(n.hint)) problems.push(`${where}: a near answer needs phrases and a hint`)

  if (q.also !== undefined && !(everyday && Object.entries(asObject(q.also)).every(([c, list]) => ['Uncommon', 'Rare'].includes(c) && Array.isArray(list) && list.every(hasText)))) problems.push(`${where}: the extra answers must be lists of words`)

  if (q.block !== undefined && (!Array.isArray(q.block) || !q.block.every(hasText))) problems.push(`${where}: block must be a list of phrases`)

  const right = new Set<string>()
  for (const a of accepted) {
    const own = new Set(phrases(a))
    for (const phrase of own) if (right.has(phrase)) problems.push(`${where}: "${phrase}" belongs to two answers`)
    own.forEach((phrase) => right.add(phrase))
  }
  for (const phrase of new Set(wrong.flatMap(phrases))) {
    if (right.has(phrase)) problems.push(`${where}: "${phrase}" is both right and wrong`)
  }
  return problems
}

function biasGapProblems(gap: Unknown): string[] {
  const problems: string[] = []
  const reports = asList(gap.reports).map(asObject)
  if (!hasText(gap.story)) problems.push('bias gap: no story')
  if (reports.length !== 2) problems.push('bias gap: needs exactly 2 reports')
  for (const r of reports) {
    if (!hasText(r.name) || !hasText(r.leftOut)) problems.push('bias gap: a report needs a name and what it left out')
    if (!httpsSite(r.url)) problems.push('bias gap: a report link must start with https://')
  }
  return problems
}

/** Everything wrong with a day. An empty list means it can be played. */
export function validateDay(day: unknown): string[] {
  const d = asObject(day)
  const problems: string[] = []
  if (!hasText(d.date) || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) problems.push('date must look like 2026-12-26')

  const isOpen = hasText(d.date) && isOpenDay(d.date)
  const questions = asList(d.questions).map(asObject)
  if (questions.length !== TOPICS.length) problems.push(`needs 7 questions, found ${questions.length}`)
  if (questions.some((q, i) => q.topic !== TOPICS[i])) problems.push(`questions must be in topic order: ${TOPICS.join(', ')}`)
  questions.forEach((q, i) => problems.push(...questionProblems(q, `question ${i + 1}`, isOpen)))
  if (d.biasGap !== undefined) problems.push(...biasGapProblems(asObject(d.biasGap)))
  return problems
}
