import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { TOPICS, type Day } from '../src/day/types'
import type { Question } from '../src/day/types'
import { validateDay } from '../src/day/validateDay'
import { ANSWERS, askAll, askTwice, pieces, PROVIDERS, VERDICTS, WRITERS, type Provider, type Tools } from './ask'
import { HELD_BACK, leftOf, openBudget, readUses } from './budget'
import { bigHeadlines, isBig } from './currents'
import { FEEDS, isDull, keep, LISTS, parseFeed, parsePib, type Headline } from './collect'
import { choices, fillTopic, isFresh, mend, pick, readAlone, type Candidate, type Story } from './draft'
import { checkDraft, claims, mainUrl, type Draft, type PastDay, type SavedPage } from './gate'
import { buildPackets, scoreSolve, scoreSupport, solveMark, notPassed, stillRejected, type Key, type Settled, type SolveItem, type Solved, type SupportItem, type Verdict } from './packet'
import { grade, passes, type Known, type Reply } from './grade'
import { older, remember, shelve, type Kept } from './shelf'
import { sameSubject } from './subject'
import { cutDoubts, readKind } from './kind'
import { isOfficial, isRealPage, plain, postedOn } from './page'
import { ENOUGH, sharing, widen } from './testers'
import { together } from './together'

const CHECKER = '.claude/skills/make-tomorrow/checker.md'
const PLAYER = '.claude/skills/make-tomorrow/player.md'
const WRITER = '.claude/skills/make-tomorrow/writer.md'
const TESTERS = '.claude/skills/make-tomorrow/testers.md', FINDER = '.claude/skills/make-tomorrow/finder.md', REWRITER = '.claude/skills/make-tomorrow/rewriter.md', SPREAD = '.claude/skills/make-tomorrow/spread.md', FITS = '.claude/skills/make-tomorrow/fits.md'
const WAIT_MS = 25_000, MAX_PAGE = 5_000_000, MAX_PAGES = 40, MAX_DRAFTS = 30, TRIES = 3, ROUNDS = 3
const read = <T>(file: string, fallback?: T): T => {
  if (!existsSync(file)) { if (fallback !== undefined) return fallback; throw new Error(`${file} is missing. Do the step that makes it first.`) }
  return JSON.parse(readFileSync(file, 'utf8'))
}
const save = (file: string, data: unknown) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)

export async function open(url: string, get: typeof fetch = fetch): Promise<{ html: string; url: string }> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await get(url, { signal: AbortSignal.timeout(WAIT_MS), headers: { 'user-agent': 'Mozilla/5.0' } })
      if (res.status >= 400 && res.status < 500) throw new Error(`status ${res.status}`, { cause: 'final' }) // asking again won't help
      if (!res.ok) throw new Error(`status ${res.status}`)
      const html = await res.text()
      if (html.length > MAX_PAGE) throw new Error('page is too big', { cause: 'final' })
      return { html, url: res.url }
    } catch (e) {
      if (attempt === TRIES || (e as Error).cause === 'final') throw e
      await new Promise((go) => setTimeout(go, 1000 * 2 ** (attempt - 1) + Math.random() * 500)) // longer each time
    }
  }
}

/** What a run needs from outside. Tests bring their own. */
type Outside = Pick<Tools, 'get' | 'sleep' | 'keys' | 'resting'> & { /** Only services that passed the test with known answers. */ checkers?: Provider[] }
/** What a round of checks found. */
interface Outcome { failed: { id: string; lines: string[]; player: string }[] }
/** Keys live only in .env.local, which git ignores. */
function real(root: string): Outside {
  if (existsSync(`${root}/.env.local`)) process.loadEnvFile(`${root}/.env.local`)
  return { get: fetch, sleep: (ms) => new Promise((go) => setTimeout(go, ms)), keys: process.env, resting: new Set() }
}

const usageFile = (root: string) => `${root}/work/usage.jsonl`

/** Opens the budget and the saved replies for one job, and always lets go of the budget. */
async function withTools<T>(root: string, outside: Outside, last: boolean, job: (t: Tools) => Promise<T>): Promise<T> {
  const dir = `${root}/work/replies`
  mkdirSync(dir, { recursive: true })
  const budget = openBudget(usageFile(root))
  const saved: Tools['saved'] = {
    get: (print) => { try { return JSON.parse(readFileSync(`${dir}/${print}.json`, 'utf8')) } catch { return undefined } }, // missing or damaged: ask again
    set: (print, replies) => { save(`${dir}/${print}.new`, replies); renameSync(`${dir}/${print}.new`, `${dir}/${print}.json`) },
  }
  try { return await job({ ...outside, budget, saved, last }) } finally { budget.close() }
}

/** Every AI reply is checked before use. */
function replies<T extends { id: string }>(file: string): T[] {
  const list = read<unknown>(file)
  if (!Array.isArray(list) || !list.every((r) => typeof r?.id === 'string')) throw new Error(`${file} must be a list, and each entry needs an id`)
  return list as T[]
}
/** A blank or broken reply isn't remembered, so the question can be played again. */
const isPlayed = (r: Solved) => typeof r.answer === 'string' && r.answer.trim() !== '' && Array.isArray(r.also) && (r.twoMeanings === null || typeof r.twoMeanings === 'string')
/** The date is the seed, so any night can be replayed exactly. A second try on the same night adds 1. */
const seedFor = (date: string, attempt: number) => Number(date.replace(/-/g, '')) * 10 + attempt

/** What a question is about, without the name of the site. */
const titleOf = (q: Question) => (q.hook?.source ?? q.factSource).title.replace(/^[^:]*: /, '')

function past(date: string, root: string): PastDay[] {
  return readdirSync(`${root}/public/days`).map((f) => read<Day>(`${root}/public/days/${f}`)).filter((d) => d.date !== date)
    .map((d) => ({ date: d.date, urls: d.questions.flatMap((q) => [mainUrl(q), ...q.accepted.flatMap((a) => (a.sources ?? []).map((s) => s.url))]), texts: d.questions.map((q) => q.text), titles: d.questions.map(titleOf) }))
}

/** Changes whenever anything a player could see changes. */
const print = (qs: unknown) => createHash('sha256').update(JSON.stringify(qs)).digest('hex')

export async function run([command, date, ...rest]: string[], root = '.', outside?: Outside): Promise<Outcome | null | void> {
  const known = () => read<Known[]>(`${root}/maker/answer-key.json`)
  /** Changes with the model, its instructions or the test, so an old pass never counts for something new. */
  const exam = (p: Provider) => print(['read twice', p.model, p.effort, readFileSync(`${root}/${CHECKER}`, 'utf8').replace(/\r/g, ''), known()])
  /** A pass from this computer, or one kept in the project for exactly this model, test and instructions. A failed test here beats a kept pass. */
  const isTrusted = (p: Provider) => {
    const here = read<Record<string, string>>(`${root}/work/trusted.json`, {})[p.name], now = exam(p)
    return here === now || (here !== `failed ${now}` && read<Record<string, string>>(`${root}/maker/trusted.json`, {})[p.name] === now)
  }
  if (command === 'grade') { // npm run day grade <replies file>
    const g = grade(known(), replies<Reply>(date))
    console.log(`${g.right} of ${g.all} right. Lies accepted: ${g.liesAccepted.length} of ${g.lies}. Overreaches accepted: ${g.tooFarAccepted.length} of ${g.tooFar}. True lines rejected: ${g.trueRejected.length} of ${g.trueLines}.`)
    for (const k of [...g.liesAccepted, ...g.tooFarAccepted, ...g.trueRejected]) console.log(`WRONG on ${k.id} (${k.group}): ${k.line}`)
    return
  }
  if (command === 'usage') { // npm run day usage
    const uses = readUses(usageFile(root))
    const n = (v: number) => v.toLocaleString('en-IN')
    for (const p of [PROVIDERS[0], ...WRITERS]) {
      const left = leftOf(uses, p, Date.now())
      console.log(`${p.name}: ${n(left.tokens)} tokens and ${n(left.requests)} requests left in this 24 hours. The last ${n(p.dayTokens * HELD_BACK)} tokens are kept for the last check.`)
    }
    return
  }
  if (command === 'trial') { // npm run day trial <groq|gemini>: how well one provider checks lines with known answers
    const only = PROVIDERS.filter((p) => p.name === date)
    if (!only.length) throw new Error(`Use: npm run day trial <${PROVIDERS.map((p) => p.name).join('|')}>`)
    const items = known().map(({ id, line, quote }) => ({ id, line, quote }))
    const { by, replies: said } = await withTools(root, outside ?? real(root), false, (t) => askTwice(readFileSync(`${root}/${CHECKER}`, 'utf8'), VERDICTS, items, t, only))
    mkdirSync(`${root}/work`, { recursive: true })
    const file = `${root}/work/trial-${date}.json`
    save(file, said)
    console.log(by)
    const g = grade(known(), said as Reply[]), passed = passes(g)
    const trust = read<Record<string, string>>(`${root}/work/trusted.json`, {})
    trust[date] = passed ? exam(only[0]) : `failed ${exam(only[0])}`
    save(`${root}/work/trusted.json`, trust)
    await run(['grade', file], root)
    console.log(passed ? `${date} may check lines.` : `${date} did NOT pass, so make won't use it to check lines.`)
    return
  }
  if (command === 'exam') { // npm run day exam <file to write>: the answer key without its answers
    return save(date, known().map(({ id, line, quote }) => ({ id, line, quote })))
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error('Use: npm run day <make|collect|read|check|alone|testers|packets|ask|score|review|kind|publish> 2026-12-27')
  const dir = `${root}/work/${date}`
  mkdirSync(dir, { recursive: true })
  const at = (name: string) => `${dir}/${name}.json`
  const pages = () => read<SavedPage[]>(at('pages'), [])
  const drafts = () => {
    const all = replies<Draft>(at('drafts'))
    if (all.length > MAX_DRAFTS || new Set(all.map((q) => q.id)).size < all.length) throw new Error(`Up to ${MAX_DRAFTS} drafts, each with its own id`)
    return all
  }
  const problems = (qs: Draft[]) => qs.map((q) => ({ q, bad: checkDraft(q, { pages: pages(), past: past(date, root), date }) }))
  /** In make, a yes only counts from a checker that passes today's test. A no always stays. */
  const settled = (): Settled => {
    const all = read<Settled>(at('settled'), {}), trusted = outside?.checkers?.map(exam)
    return trusted ? Object.fromEntries(Object.entries(all).filter(([, v]) => !v.ok || trusted.includes(v.by ?? ''))) : all
  }
  /** Changes with the drafts, and with the pages they use. */
  const stamp = (qs: Draft[]) => {
    const used = new Set(qs.flatMap((q) => claims(q).flatMap((c) => c.urls)))
    return print([qs, pages().filter((p) => used.has(p.url))])
  }
  const solved = () => read<Record<string, Solved>>(at('solved'), {})
  const passing = () => problems(drafts()).filter((r) => r.bad.length === 0).map((r) => r.q)

  const stories = () => read<Candidate[]>(at('pool'), [])
  const rules = () => readFileSync(`${root}/${WRITER}`, 'utf8')
  const codeCheck = (q: Draft) => checkDraft(q, { pages: pages(), past: past(date, root), date })
  /** The testers play a question once. */
  const test = async (qs: Draft[], t: Tools): Promise<Draft[]> => {
    const how = { testers: readFileSync(`${root}/${TESTERS}`, 'utf8'), finder: readFileSync(`${root}/${FINDER}`, 'utf8'), rewriter: readFileSync(`${root}/${REWRITER}`, 'utf8'), spread: readFileSync(`${root}/${SPREAD}`, 'utf8'), fits: readFileSync(`${root}/${FITS}`, 'utf8') }
    return together(qs.map((q) => async (ask) => (q.testers ? q : widen(q, how, codeCheck, t, ask))), sharing(how))
  }
  /** Drafts written by a person or by Claude are never overwritten. */
  const byHand = () => existsSync(at('drafts')) && !read<string[]>(at('written'), []).includes(print(read(at('drafts'))))
  // The mark of the old drafts stays too, in case the computer stops between these two saves.
  const saveDrafts = (qs: Draft[]) => { save(at('written'), [...read<string[]>(at('written'), []).slice(-1), print(qs)]); save(at('drafts'), qs) }

  if (command === 'make') { // npm run day make <date>: everything up to the review. Safe to run again: it goes on from where it stopped, because every reply is saved.
    if (existsSync(`${root}/public/days/${date}.json`)) throw new Error(`${date} is already published.`)
    if (byHand()) throw new Error(`The drafts for ${date} were written or changed by hand, so make leaves them alone. Use check, packets, ask and review.`)
    const out = outside ?? real(root), last = rest[0] === 'last'
    const step = (...args: string[]) => run([args[0], date, ...args.slice(1)], root, out)

    // Only a service that passes the test with known answers may check a day. The other one is still allowed to write.
    const checkers: Provider[] = []
    for (const p of PROVIDERS.filter((x) => out.keys[x.keyName])) {
      const passed = () => isTrusted(p)
      try { if (!passed()) await run(['trial', p.name], root, out) } catch (e) { console.log(`${p.name} could not be tested: ${(e as Error).message}`) }
      if (passed()) { checkers.push(p); break } // one is enough. Testing the writer too would only use up its limit
    }
    if (!checkers.length) throw new Error('No checker passed the test with known answers, so nothing was checked. Look at the WRONG lines above.')

    // A topic that ended empty last time starts over with new stories, without the ones that failed.
    const dropped = read<Record<string, string[]>>(at('dropped'), {}), picks = read<Record<string, Candidate[]>>(at('picks'), {})
    for (const t of read<string[]>(at('empty'), [])) {
      dropped[t] = [...new Set([...(dropped[t] ?? []), ...(picks[t] ?? []).map((c) => c.url)])]
      delete picks[t]
    }
    save(at('dropped'), dropped); save(at('picks'), picks)
    save(at('pool'), stories().filter((c) => picks[c.topic])); save(at('empty'), [])

    if (TOPICS.some((t) => !stories().some((c) => c.topic === t))) await step('collect')
    const seed = seedFor(date, 0)
    const offers = Object.fromEntries(TOPICS.filter((t) => !picks[t]).map((t) => [t, choices(stories(), t, { date, seed, past: past(date, root), dropped: dropped[t] })]))
    // Older big news, only where today's news is dull, for 2 topics a day at most.
    const taken = Object.values(picks).filter((list) => list.some((c) => c.kind === 'big')).length
    const all = shelve(offers, read<Kept[]>(`${root}/work/shelf.json`, []), { date, past: past(date, root), dropped, taken })
    Object.assign(picks, await withTools(root, out, last, (t) => pick(all, t)))
    save(at('picks'), picks)
    const wanted = Object.values(picks).flat().map((c) => c.url).filter((u) => !pages().some((p) => p.url === u))
    if (wanted.length) await step('read', ...wanted)

    const saved = new Map(pages().map((p) => [p.url, p]))
    const queue = Object.fromEntries(TOPICS.map((t) => [t, (picks[t] ?? []).flatMap((from): Story[] => {
      const page = saved.get(from.url)
      return page && isFresh(from, page, date) ? [{ from, page }] : []
    })]))
    const now = new Map<string, Draft>()
    const fill = (topics: readonly string[]) => withTools(root, out, last, async (t) => {
      for (const topic of topics) {
        // Never two questions on one subject in a day.
        const others = [...now.values()].filter((d) => d.topic !== topic && d.kind !== 'always').map(titleOf)
        const left = queue[topic].filter((s) => s.from.kind === 'always' || !others.some((o) => sameSubject(o, s.from.title)))
        queue[topic] = left
        const q = await fillTopic(left, rules(), codeCheck, t)
        if (q) now.set(topic, q); else now.delete(topic)
      }
    })
    await fill(TOPICS)
    for (let round = 1; round <= ROUNDS && now.size; round++) {
      const play = async () => { for (const q of await withTools(root, out, last, (t) => test([...now.values()], t))) now.set(q.topic, q) }
      const unfair = () => [...now.values()].filter((q) => q.testers && q.testers.covered < ENOUGH).map((q) => q.topic)
      await play()
      if (unfair().length) { console.log(`Testers typed too much that isn't on the list, so another story gets its turn: ${unfair().join(', ')}`); await fill(unfair()); await play() }
      for (const t of unfair()) now.delete(t)
      if (!now.size) break
      saveDrafts([...now.values()])
      const wrote = new Set([...now.values()].flatMap((q) => q.writers ?? []))
      out.checkers = checkers.filter((p) => !wrote.has(p.model))
      if (!out.checkers.length) throw new Error('The only checker left also wrote some of these questions, and nobody checks their own work. Run it again when the other service has room.')
      const final = last || round === ROUNDS ? ['last'] : []
      let found: Outcome | null = null
      for (let tries = 0; !found && tries < 2; tries++) { // fell for a trap: a new packet, once a run
        const attempt = read<number>(at('attempt'), 0)
        await step('packets', String(attempt))
        found = await step('ask', ...final) ?? null
        if (!found) save(at('attempt'), attempt + 1)
      }
      if (!found) throw new Error('The checker fell for a trap twice, so nothing it said counts. Try again tomorrow.')
      process.exitCode = 0
      if (!found.failed.length) break
      const replace: string[] = []
      for (const f of found.failed) {
        const q = [...now.values()].find((x) => x.id === f.id)!
        // The blind player's own answer is never added, or a wrong answer could prove itself right. That question is replaced.
        const fixed = round < ROUNDS && f.lines.length ? await withTools(root, out, last, (t) => mend(q, f.lines, saved.get(q.factSource.url)!, rules(), codeCheck, t)) : null
        // Sent back with the same bad line: more rounds won't help, so the next story gets its turn.
        if (fixed && !stillRejected([fixed], settled()).length) now.set(q.topic, fixed)
        else { now.delete(q.topic); if (round < ROUNDS) replace.push(q.topic) }
      }
      await fill(replace)
    }
    const empty = TOPICS.filter((t) => !now.has(t))
    save(at('empty'), empty)
    if (empty.length) return console.log(`\nNo good question yet for: ${empty.join(', ')}. The other ${now.size} are saved. Run it again for new stories. Nothing is published.`)
    await step('review')
    console.log('Read it, then say yes or no. Nothing is published.')
  } else if (command === 'collect') {
    const web = outside?.get
    const lists = await Promise.all(FEEDS.map(async (f) => {
      try {
        const { html } = await open(f.url, web)
        const all: Headline[] = f.kind === 'pib' ? parsePib(html) : parseFeed(html)
        const kept = all.filter((h) => keep(h.title))
        console.log(`\n${f.name}: ${kept.length} kept, ${all.length - kept.length} left out`)
        for (const h of kept) console.log(`- ${h.posted ?? ''} ${h.title}\n  ${h.url}`)
        return kept
      } catch (e) { console.log(`\n${f.name}: COULD NOT OPEN (${(e as Error).message})`); return [] }
    }))
    save(at('headlines'), lists.flat())
    const [, month, day] = date.split('-')
    const always = await Promise.all(LISTS.map(async (l) => {
      try {
        const urls = l.urls(+month, +day)
        const tries = await Promise.allSettled(urls.map(async (u) => l.read((await open(u, web)).html, +month, +day)))
        const got = tries.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])) // one dead page doesn't lose the rest
        if (urls.length && !got.length) throw (tries[0] as PromiseRejectedResult).reason
        const all = [...new Map((urls.length ? got.flat() : l.read('', +month, +day)).map((h) => [h.url, h])).values()].filter((h) => keep(h.title))
        console.log(`\n${l.name}: ${all.length} pages for ${l.topic}`)
        return all.map((h): Candidate => ({ ...h, topic: l.topic, kind: 'always' }))
      } catch (e) { console.log(`\n${l.name}: COULD NOT OPEN (${(e as Error).message})`); return [] }
    }))
    const found = [...lists.flatMap((l, i) => l.filter((h) => !isDull(h.title)).map((h): Candidate => ({ ...h, topic: FEEDS[i].topic, kind: 'news' }))), ...always.flat()]
    const { keys } = outside ?? real(root)
    if (keys.CURRENTS_API_KEY) {
      try {
        const headlines = await bigHeadlines(keys.CURRENTS_API_KEY, web)
        for (const c of found) if (c.kind === 'news' && isBig(c.title, headlines)) c.big = true
        // The run makes tomorrow, so the papers were read the day before.
        const shelf = remember(read<Kept[]>(`${root}/work/shelf.json`, []), found, headlines, new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10))
        save(`${root}/work/shelf.json`, shelf)
        console.log(`\nNews shelf: ${shelf.length} stories kept, ${older(shelf, date).length} old enough to come back`)
        console.log(`\nCurrents: ${headlines.length} headlines from India, ${found.filter((c) => c.big).length} of our official stories are in the news`)
      } catch (e) { console.log(`\nCurrents: COULD NOT USE (${(e as Error).message}). The day goes on without it.`) }
    }
    // A topic that already had stories keeps them, so running again doesn't change what was picked.
    const before = stories()
    save(at('pool'), TOPICS.flatMap((t) => { const had = before.filter((c) => c.topic === t); return had.length ? had : found.filter((c) => c.topic === t) }))
    try {
      const { events } = JSON.parse((await open(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/${month}/${day}`, web)).html) as { events: { year: number; text: string }[] }
      console.log('\nOn this day (ideas only, from Wikipedia. Find an official page for proof):')
      for (const e of events.filter((x) => keep(x.text))) console.log(`- ${e.year} ${e.text}`)
    } catch (e) { console.log(`\nOn this day: COULD NOT OPEN (${(e as Error).message})`) }
  } else if (command === 'read') {
    const have = new Map(pages().map((p) => [p.url, p]))
    const dated = new Map([...read<Headline[]>(at('headlines'), []), ...Object.values(read<Record<string, Candidate[]>>(at('picks'), {})).flat()].map((h) => [h.url, h.posted]))
    if (new Set([...have.keys(), ...rest]).size > MAX_PAGES) throw new Error(`Up to ${MAX_PAGES} pages a day`)
    await Promise.all(rest.map(async (url) => {
      if (!isOfficial(url)) return console.log(`NOT AN OFFICIAL SITE ${url}`)
      try {
        const got = await open(url, outside?.get)
        if (!isOfficial(got.url)) return console.log(`LEFT THE OFFICIAL SITE ${url}`)
        const text = plain(got.html)
        if (!isRealPage(text)) return console.log(`NOTHING THERE ${url}`)
        have.set(url, { url, posted: postedOn(text) ?? dated.get(url) ?? null, text })
        console.log(`saved ${text.length} letters, posted ${have.get(url)!.posted ?? 'unknown'}: ${url}`)
      } catch (e) { console.log(`COULD NOT OPEN ${url} (${(e as Error).message})`) }
    }))
    save(at('pages'), [...have.values()])
  } else if (command === 'check') {
    const rows = problems(drafts())
    for (const { q, bad } of rows) console.log(bad.length ? `DROP ${q.id}\n  ${bad.join('\n  ')}` : `ok   ${q.id}`)
    console.log(`${rows.filter((r) => !r.bad.length).length} of ${rows.length} pass the code checks`)
  } else if (command === 'alone') { // For drafts written by hand: is each question clear, and is its news in it?
    const verdicts = await withTools(root, outside ?? real(root), rest[0] === 'last', (t) => readAlone(drafts(), t))
    for (const q of drafts()) console.log(`${verdicts.get(q.id)}  ${q.id}: ${q.text}`)
  } else if (command === 'testers') { // For drafts written by hand: shows what the testers would change, and leaves the drafts alone.
    const tested = await withTools(root, outside ?? real(root), rest[0] === 'last', (t) => test(drafts(), t))
    for (const q of tested) console.log(`\n${q.id}: ${q.text}\n${q.testers ? `${q.accepted.map((a) => `- ${a.name}: ${a.category}, ${q.testers!.said[a.name] ?? 0} of ${q.testers!.people}`).join('\n')}\n  added: ${q.testers.added.join(', ') || 'nothing'}\n  still not on the list: ${q.testers.missed.join(', ') || 'nothing'}\n  ${Math.round(q.testers.covered * 100)}% of what they typed counts\n  other words tried: ${q.testers.reworded.tried}, refused before and now added: ${q.testers.reworded.added.join(', ') || 'none'}` : 'NO TESTERS PLAYED THIS'}`)
    save(at('tested'), tested)
  } else if (command === 'packets') {
    const good = passing()
    const { support, solve, key } = buildPackets(good, pages(), seedFor(date, Number(rest[0] ?? 0)), known(), settled())
    for (const f of stillRejected(good, settled())) console.log(`NOT ASKED AGAIN ${f.question}, ${f.where}: "${f.line}"\n     Change it first: ${f.problem}`)
    const have = solved(), toPlay = solve.filter((i) => !have[solveMark(i)])
    // An old reply must never count for a new packet, because both use the same ids.
    for (const [name, items] of [['support', support], ['solve', toPlay]] as const) {
      if (existsSync(at(`${name}-replies`)) && JSON.stringify(read(at(name), null)) !== JSON.stringify(items)) renameSync(at(`${name}-replies`), at(`${name}-replies-old`))
      save(at(name), items)
    }
    save(at('key'), { made: stamp(good), key })
    console.log(`${support.length} lines to check in ${at('support')}, ${toPlay.length} questions to play in ${at('solve')}`)
  } else if (command === 'ask' || command === 'score') {
    const good = passing(), { made, key } = read<{ made: string; key: Key }>(at('key'))
    if (made !== stamp(good)) throw new Error('The drafts or pages changed after the packets were made. Run packets again.')
    const support = read<SupportItem[]>(at('support')), toPlay = read<SolveItem[]>(at('solve'))
    if (command === 'score') { finish(checkLines(rest.join(' ') || 'not named')); return }
    return withTools(root, outside ?? real(root), rest[0] === 'last', async (t) => {
      const put = async (name: 'support' | 'solve', instructions: string, schema: typeof VERDICTS, items: { id: string }[], who?: Provider[]) => {
        const said: { id: string }[] = [], names = new Set<string>()
        // The line packet stays whole, because its traps prove one model. The player has no traps, so each piece stands alone
        // and a day that is too big for today can be finished tomorrow.
        for (const part of name === 'support' ? [items].filter((x) => x.length) : pieces(items)) {
          const got = await (name === 'support' ? askTwice : askAll)(readFileSync(`${root}/${instructions}`, 'utf8'), schema, part, t, who)
          said.push(...got.replies)
          names.add(got.by)
        }
        const by = [...names].join(' and ') || 'nobody, nothing new to ask'
        save(at(`${name}-replies`), said)
        console.log(`${name}: ${said.length} answered by ${by}`)
        return by
      }
      // Two separate jobs, so the blind player never sees the answers inside the checker's lines.
      // The player costs the most, so it only gets questions whose lines all passed.
      const lines = checkLines(await put('support', CHECKER, VERDICTS, support, outside?.checkers))
      if (!lines) return null
      const out = new Set(lines.rejected.map((f) => f.question))
      await put('solve', PLAYER, ANSWERS, toPlay.filter((i) => !out.has(i.id)))
      return finish(lines)
    })

    /** Null when the checker can't be trusted. */
    function checkLines(checker: string) {
      const said = scoreSupport(key, support.length ? replies<Verdict>(at('support-replies')) : [])
      const log = (player: string[]) => appendFileSync(`${root}/maker/log.jsonl`, `${JSON.stringify({ date, checker, instructions: existsSync(`${root}/${CHECKER}`) ? print(readFileSync(`${root}/${CHECKER}`, 'utf8')).slice(0, 8) : '', trusted: said.trusted, traps: said.traps, missed: said.missed.map((m) => m.line), failed: said.failed.map((f) => ({ line: f.line, problem: f.problem })), player })}\n`)
      if (!said.trusted) {
        log([])
        for (const l of said.missed) console.log(`FELL FOR A TRAP (${l.trap}): ${l.line}`)
        for (const l of said.harsh) console.log(`REJECTED A LINE KNOWN TO BE FINE: ${l.line}`)
        console.log(`None of this checker's replies count. Run "packets ${date} 1" for a new packet and ask a fresh one.`)
        process.exitCode = 1
        return null
      }
      if (support.length) console.log(`The checker caught all ${said.traps} traps.`)
      const now = settled()
      const who = PROVIDERS.find((p) => checker.endsWith(p.model)), by = who && exam(who)
      for (const k of Object.values(key).filter((x) => !x.trap)) { const f = said.failed.find((x) => x.mark === k.mark); if (f?.verdict !== 'no reply' && now[k.mark]?.ok !== false) now[k.mark] = { ok: !f, problem: f?.problem ?? '', by } } // a rejected line stays rejected until it changes
      save(at('settled'), now)
      const rejected = notPassed(good, now)
      for (const f of rejected) console.log(`FAIL ${f.question}, ${f.where}: "${f.line}"\n     ${f.verdict}: ${f.problem}`)
      return { rejected, log, checker }
    }

    function finish(lines: ReturnType<typeof checkLines>): Outcome | null {
      if (!lines) return null
      const have = solved(), asked = new Map(toPlay.map((i) => [i.id, solveMark(i)]))
      for (const reply of toPlay.length ? replies<Solved>(at('solve-replies')) : []) if (asked.has(reply.id) && isPlayed(reply)) have[asked.get(reply.id)!] = reply
      save(at('solved'), have)
      const failed = new Set(lines.rejected.map((f) => f.question))
      // Old replies are judged again against today's answer list, so an answer we add later counts.
      const known = buildPackets(good, pages(), 0).solve.flatMap((i) => (have[solveMark(i)] ? [{ ...have[solveMark(i)], id: i.id }] : []))
      const played = scoreSolve(good, known).filter((s) => s.problem !== 'no reply' || !failed.has(s.id)) // a question with a failed line was never played
      // Kept, so failures can be read by hand and counted later.
      if (support.length || toPlay.length) lines.log(played.filter((s) => !s.ok).map((s) => s.problem))
      for (const s of played) {
        if (!s.ok) { failed.add(s.id); console.log(`FAIL ${s.id}, blind player: ${s.problem}`) }
        if (s.unlisted.length) console.log(`note ${s.id}, other answers it tried: ${s.unlisted.join(' | ')}`)
      }
      const passed = good.filter((q) => !failed.has(q.id))
      const checkers = [...new Set([...(existsSync(at('passed')) ? read<{ checkers?: string[] }>(at('passed')).checkers ?? [] : []), ...(support.length ? [lines.checker] : [])])]
      save(at('passed'), { made, ids: passed.map((q) => q.id), checkers, tried: Object.fromEntries(played.map((s) => [s.id, s.unlisted])) })
      console.log(`${passed.length} of ${good.length} passed everything. Topics still empty: ${TOPICS.filter((t) => !passed.some((q) => q.topic === t)).join(', ') || 'none'}`)
      return { failed: [...failed].map((id) => ({
        id, lines: lines.rejected.filter((f) => f.question === id).map((f) => `${f.where}: "${f.line}" is not fully proved by its quote. ${f.problem}`),
        player: played.find((s) => s.id === id && !s.ok)?.problem ?? '',
      })) }
    }
  } else if (command === 'review') {
    const good = passing(), { made, ids, checkers = [], tried = {} } = read<{ made: string; ids: string[]; checkers?: string[]; tried?: Record<string, string[]> }>(at('passed'))
    if (made !== stamp(good)) throw new Error('The drafts or pages changed after they were scored. Score them again.')
    // The ids can name the choice; otherwise the first passing draft of each topic wins.
    const ok = good.filter((q) => ids.includes(q.id))
    const chosen = TOPICS.map((t) => ok.find((q) => q.topic === t && rest.includes(q.id)) ?? ok.find((q) => q.topic === t))
    if (chosen.some((q) => !q)) throw new Error(`No question for: ${TOPICS.filter((_, i) => !chosen[i]).join(', ')}`)
    const day: Day = { date, questions: (chosen as Draft[]).map(({ kind: _kind, jokes: _jokes, writers: _writers, testers: _testers, ...q }, i) => ({ ...q, id: `${date}-${i + 1}` })) }
    const wrong = validateDay(day)
    if (wrong.length) throw new Error(wrong.join('\n'))
    save(at('day'), { made: print(day), day })
    const writers = [...new Set((chosen as Draft[]).flatMap((q) => q.writers ?? []))]
    const lines = [`# ${date}: ready for your yes`, `\nWritten by: ${writers.join(', ') || 'a person or Claude'}. Lines checked by: ${checkers.join(', ') || 'not named'}.`]
    ;(chosen as Draft[]).forEach((q, i) => {
      lines.push(`\n## ${i + 1}. ${q.topic}\n**${q.text}**\n`, ...q.accepted.map((a) => `- **${a.name}**${a.category ? ` (${a.category}${q.testers ? `, ${q.testers.said[a.name] ?? 0} of ${q.testers.people} testers` : ''})` : ''}: ${a.why ?? 'no joke'}\n  - Counts as right: ${a.match.join(', ')}${a.sources ? `\n  - Proof: “${a.sources[0].quote}”` : ''}`), ...q.wrong.map((w) => `- Known wrong: ${w.match.join(', ')}. ${w.why}`), `\n${q.writers?.length ? `Written by ${q.writers.join(' and ')}. ` : ''}Picture: ${q.picture}. Source shown to players: ${q.factSource.title}\n`)
      if (tried[q.id]?.length) lines.push(`Other answers the blind player tried. Are any right? ${tried[q.id].join(', ')}\n`)
      if (q.hook && q.writers?.length) lines.push(`Nobody checked the jokes on the answers, or the light line${q.hook.scene ? ` “${q.hook.scene}”` : ''}: NOT CHECKED. Read each one.\n`)
      if (!q.testers) lines.push('NO TESTERS PLAYED THIS, so its categories are the writer\'s guess.\n')
      if (q.testers?.added.length) lines.push(`Added by the testers, NOT CHECKED by a person: ${q.testers.added.join(', ')}\n`)
      if (q.testers) lines.push(`${Math.round(q.testers.covered * 100)}% of what testers typed counts. Other words tried: ${q.testers.reworded.tried}, refused before and now added, NOT CHECKED: ${q.testers.reworded.added.join(', ') || 'none'}\n`)
      if (q.also) lines.push(`Counts too, but not shown, NOT CHECKED by a person: ${Object.values(q.also).flat().join(', ')}\n`)
      if (q.testers?.dropped?.length) lines.push(`Thrown out because they don't fit: ${q.testers.dropped.join(', ')}\n`)
      if (q.testers?.missed.length) lines.push(`Testers also said, and it doesn't count: ${q.testers.missed.join(', ')}\n`)
      if (q.jokes?.length) lines.push(`Other jokes, NOT CHECKED: ${q.jokes.join(' / ')}\n`)
      for (const c of claims(q).filter((x) => !x.where.startsWith('answer'))) lines.push(`- ${c.text}\n  - “${c.quotes.join('” “')}” [page](${c.urls[0]})`)
      const spare = ok.filter((x) => x.topic === q.topic && x !== q)
      if (spare.length) lines.push(`\nSpare: ${spare.map((s) => `${s.text} (${s.id})`).join(' / ')}`)
    })
    writeFileSync(`${dir}/review.md`, `${lines.join('\n')}\n`)
    console.log(`Written: ${dir}/review.md`)
  } else if (command === 'kind') { // npm run day kind <date>: the last reader, for days no person reads. Leaves day.json only when the day may be published.
    const { made, day } = read<{ made: string; day: Day }>(at('day'))
    if (made !== print(day)) throw new Error('The day changed after its review. Review it again.')
    rmSync(at('day')) // comes back at the end, so a stop halfway never leaves an unread day behind
    const out = outside ?? real(root), wrote = new Set(drafts().flatMap((q) => q.writers ?? []))
    const readers = PROVIDERS.filter((p) => isTrusted(p) && !wrote.has(p.model))
    if (!readers.length) throw new Error('No trusted service is left to read the jokes, so there is no day to publish.')
    const doubts = await withTools(root, out, true, async (t) => await readKind(day, seedFor(date, 0), t, readers, root) ?? await readKind(day, seedFor(date, 1), t, readers, root))
    if (!doubts) throw new Error('The last reader got the planted jokes wrong twice, so there is no day to publish.')
    const { day: left, cut, topics } = cutDoubts(day, doubts)
    for (const d of doubts) console.log(`${d.part === 'whole' ? 'NEW STORY NEEDED' : 'CUT'}: ${d.line.slice(0, 160)} (${d.problem})`)
    if (topics.length) { save(at('empty'), topics); return console.log(`Not good enough to publish: ${topics.join(', ')}. Run make again for new stories.`) }
    const wrong = validateDay(left)
    if (wrong.length) throw new Error(wrong.join('\n'))
    save(at('day'), { made: print(left), day: left })
    if (cut.length) appendFileSync(`${dir}/review.md`, `\n## Cut by the last reader\n${cut.map((c) => `- ${c}`).join('\n')}\n`)
    console.log(`The last reader is happy. ${cut.length} jokes or hints cut.`)
  } else if (command === 'publish') {
    // Only after Parth has said yes to this exact day.
    const { made, day } = read<{ made: string; day: Day }>(at('day'))
    if (made !== print(day)) throw new Error('The day changed after its review. Review it again.')
    const file = `${root}/public/days/${date}.json`
    if (existsSync(file)) {
      if (print(read(file)) === made) return console.log(`${file} is already saved, nothing to do.`)
      throw new Error(`A different ${file} already exists. It is never overwritten.`)
    }
    save(file, day)
    console.log(`Saved public/days/${date}.json. Now run: npm run real-words, npm run check-quotes, npm test`)
  } else throw new Error(`Unknown command: ${command}`)
}
