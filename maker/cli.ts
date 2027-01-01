import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { askTwice, BadReply, PROVIDERS, VERDICTS, WRITERS, type Provider, type Tools } from './ask'
import { HELD_BACK, leftOf, openBudget, readUses } from './budget'
import type { Day } from './facts'
import { grade, passes, type Known, type Reply } from './grade'
import { cutDoubts, readKind } from './kind'
import { buildPacket, marksOf, scorePacket, type Verdict } from './packet'
import { examine, inShort, lookAt } from './look'
import { wordsOf, plain } from './page'
import { daysReady, makePicture, seedOf, NAMES, NEWS_DAYS, newsFirst, nextTales, toTell, type TaleFile } from './picture'
import { missing } from './speak'
import { validateDay } from './validate'
import { inTurn, voices } from './voices'
import { todayInIndia } from '../src/day/today'
import type { StoryFile } from '../src/story/types'
import { choose, daysOld, inOrder, isTech, linksOf, plainStory, write, type Draft } from './story'
import { mourned, article, inTheNews, isArticle, linkTo, polite, reopen, unusual, type Article, type Idea } from './wiki'

const RULES = '.claude/skills/make-tomorrow'
/** True stories with their proof. The picture maker draws from these. */
const FACTS = 'maker/facts'
/** How many articles one run may try, and how many new stories may wait to be drawn. Our guesses, to stay inside the free limits. */
const MOST_TRIED = 8, WAITING = 3
/** Funny articles are picked from a new part of the long list each day. */
const FUN_A_DAY = 160
/** Days of picture stories to keep ready, and how long one run may go on making them. */
const AHEAD = 5, ENOUGH = 3, MINUTES = 50
const read = <T>(file: string, fallback?: T): T => {
  if (!existsSync(file)) { if (fallback !== undefined) return fallback; throw new Error(`${file} is missing. Do the step that makes it first.`) }
  return JSON.parse(readFileSync(file, 'utf8'))
}
const save = (file: string, data: unknown) => { writeFileSync(`${file}.new`, `${JSON.stringify(data, null, 2)}\n`); renameSync(`${file}.new`, file) }
/** Changes whenever anything a player could see changes. */
const print = (qs: unknown) => createHash('sha256').update(JSON.stringify(qs)).digest('hex')

/** What a run needs from outside. Tests bring their own. */
export type Outside = Pick<Tools, 'get' | 'sleep' | 'keys' | 'resting' | 'pace'> & { web?: typeof fetch; now?: Date; /** The robot that plays a story before players do. */ eyes?: Eyes }
export interface Eyes { examine: typeof examine; lookAt: typeof lookAt; missing: typeof missing }
/** The faults made on purpose are placed for this story. On another one some land outside the picture. */
const EXAM_STORY = 'lake'
const EYES: Eyes = { examine, lookAt, missing }
/** Keys live only in .env.local, which git ignores. */
function real(root: string): Outside {
  if (existsSync(`${root}/.env.local`)) process.loadEnvFile(`${root}/.env.local`)
  return { get: fetch, sleep: (ms) => new Promise((go) => setTimeout(go, ms)), keys: process.env, resting: new Set(), pace: new Map() }
}
const usageFile = (root: string) => `${root}/work/usage.jsonl`
/** Opens the budget and the saved replies for one job, and always lets go of the budget. */
async function withTools<T>(root: string, outside: Outside, last: boolean, job: (t: Tools) => Promise<T>): Promise<T> {
  const dir = `${root}/work/replies`
  mkdirSync(dir, { recursive: true })
  const budget = openBudget(usageFile(root))
  const saved: Tools['saved'] = {
    get: (mark) => { try { return JSON.parse(readFileSync(`${dir}/${mark}.json`, 'utf8')) } catch { return undefined } }, // missing or damaged: ask again
    set: (mark, replies) => save(`${dir}/${mark}.json`, replies),
  }
  try { return await job({ ...outside, budget, saved, last }) } finally { budget.close() }
}
/** Counts and refusals under these exact rules. When a rule is corrected, a story refused under the old one gets a new chance. */
const notesOf = (root: string) => {
  const mark = print(['checker', 'kind', 'picture'].map((n) => readFileSync(`${root}/${RULES}/${n}.md`, 'utf8').replace(/\r/g, ''))).slice(0, 8)
  return { tried: `${root}/work/pictures-${mark}.json`, refused: `${root}/work/refused-${mark}.json` }
}
const days = (root: string) => readdirSync(`${root}/${FACTS}`).map((f) => read<Day>(`${root}/${FACTS}/${f}`))

export async function run([command, date]: string[], root = '.', outside?: Outside): Promise<void> {
  const rule = (name: string) => readFileSync(`${root}/${RULES}/${name}.md`, 'utf8')
  const known = () => read<Known[]>(`${root}/maker/answer-key.json`)
  /** Changes with the model, its instructions or the test, so an old pass never counts for something new. */
  const exam = (p: Provider) => print(['read twice', p.model, p.effort, rule('checker').replace(/\r/g, ''), known()])
  /** A pass from this computer, or one kept in the project for exactly this model, test and instructions. A failed test here beats a kept pass. */
  const isTrusted = (p: Provider) => {
    const here = read<Record<string, string>>(`${root}/work/trusted.json`, {})[p.name], now = exam(p)
    return here === now || (here !== `failed ${now}` && read<Record<string, string>>(`${root}/maker/trusted.json`, {})[p.name] === now)
  }
  if (command === 'usage') { // npm run day usage
    const uses = readUses(usageFile(root)), n = (v: number) => v.toLocaleString('en-IN')
    for (const p of [PROVIDERS[0], ...WRITERS]) {
      const left = leftOf(uses, p, Date.now())
      console.log(`${p.name}: ${n(left.tokens)} tokens and ${n(left.requests)} requests left in this 24 hours. The last ${n(p.dayTokens * HELD_BACK)} tokens are kept for the last check.`)
    }
    return
  }
  /** The first service that passes the test with known answers. Nobody else may check. */
  const findChecker = async (o: Outside): Promise<Provider[]> => {
    for (const p of PROVIDERS.filter((x) => o.keys[x.keyName])) {
      try { if (!isTrusted(p)) await run(['trial', p.name], root, o) } catch (e) { console.log(`${p.name} could not be tested: ${(e as Error).message}`) }
      if (isTrusted(p)) return [p]
    }
    return []
  }
  if (command === 'picture') { // npm run day picture: new picture stories until enough days are ready or a free limit is used up
    const o = outside ?? real(root), today = todayInIndia(o.now ?? new Date()), files = `${root}/public/stories`, taleDir = `${root}/public/tales`, triedFile = notesOf(root).tried
    const tales = () => readdirSync(taleDir).map((f) => read<TaleFile>(`${taleDir}/${f}`)), drawn = () => readdirSync(files).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
    const fill = () => { for (const t of nextTales(tales(), drawn(), today)) { save(`${taleDir}/${t.date}.json`, t); console.log(`${t.date} has picture stories: ${t.stories.join(' and ')}`) } }
    mkdirSync(`${root}/work`, { recursive: true }); fill()
    if (daysReady(tales(), today) >= AHEAD) return console.log(`${AHEAD} days are ready, so nothing new is needed.`)
    // The robot must first find faults made on purpose. If it can't, nothing is made, because nobody could say whether it may be published.
    const eyes = o.eyes ?? EYES, blind = await eyes.examine(read<StoryFile>(`${files}/${EXAM_STORY}.json`), root)
    if (blind.length) throw new Error(`The robot that tests the screens did not pass its own test, so nothing new was made: ${blind.join('; ')}`)
    const checkers = await findChecker(o)
    if (!checkers.length) throw new Error('No checker passed the test with known answers, so nothing new was made.')
    const whyFile = notesOf(root).refused, began = Date.now(); let made = 0
    const rules = `${rule('picture')}${NAMES}\n# An example of a good reply, about another story\n${readFileSync(`${root}/${RULES}/picture-example.json`, 'utf8')}`
    while (daysReady(tales(), today) < AHEAD) {
      const tried = read<Record<string, number>>(triedFile, {}), refused = read<Record<string, string[]>>(whyFile, {}), [from] = toTell(days(root), drawn(), tried, today)
      if (!from) { console.log('No proven story is left to draw.'); break }
      if (Date.now() - began > MINUTES * 60_000) { console.log('Time is up. The next run goes on from here.'); break }
      const start = tried[from.id] ?? 0, told = drawn().map((n) => read<StoryFile>(`${files}/${n}.json`))
      console.log(`${from.id}, draft ${start + 1}`)
      let story: StoryFile | string[]
      try {
        story = await withTools(root, o, date === 'last', (t) => makePicture(from, { rules, checker: rule('checker'), kind: rule('kind'), checkers, known: known(), told, start, avoid: refused[from.id], seed: seedOf(from.id, start), look: async (s) => inShort(await eyes.lookAt(s, { root, shots: `${root}/work/robot` })), log: console.log }, t))
      } catch (e) {
        if (!made && !(e instanceof BadReply)) throw e // most often a used up limit. Every finished step is saved for the next run
        console.log(`Stopped: ${(e as Error).message}`)
        if (!(e instanceof BadReply)) break
        story = ['no writer sent a usable reply']
      }
      const fine = !Array.isArray(story)
      if (fine) { save(`${files}/${from.id}.json`, story); made++; if (from.important) for (const t of newsFirst(tales(), from.id, today)) save(`${taleDir}/${t.date}.json`, t) } else { save(triedFile, { ...tried, [from.id]: start + 1 }); save(whyFile, { ...refused, [from.id]: (story as string[]).slice(0, 8) }) }
      console.log(`${fine ? 'READY ' : 'no    '} picture story: ${from.id}`); fill()
    }
    return
  }
  if (command === 'robot') { // npm run day robot: the robot's own test, with faults made on purpose
    const blind = await (outside?.eyes ?? EYES).examine(read<StoryFile>(`${root}/public/stories/${EXAM_STORY}.json`), root)
    if (blind.length) throw new Error(`The robot did not pass its own test: ${blind.join('; ')}`)
    console.log('The robot found every planted fault, and nothing wrong in a good story.')
    return
  }
  if (command === 'ready') { // npm run day ready [date]: the last look at a day before players get it. Tomorrow, when no date is given
    const o = outside ?? real(root), eyes = o.eyes ?? EYES, day = date ?? todayInIndia(new Date((o.now ?? new Date()).getTime() + 86_400_000)), file = `${root}/public/tales/${day}.json`
    if (!existsSync(file)) throw new Error(`${day} has no new stories, so it will play an earlier pair again`)
    const bad: string[] = []
    for (const id of read<TaleFile>(file).stories) {
      for (const x of inShort(await eyes.lookAt(read<StoryFile>(`${root}/public/stories/${id}.json`), { root, shots: `${root}/work/robot` }))) bad.push(`${id}: ${x}`)
      for (const lang of ['hi', 'en'] as const) { const n = eyes.missing(id, lang).length; if (n) bad.push(`${id}: ${n} lines have no voice (${lang})`) }
    }
    if (bad.length) throw new Error(`${day} is not ready.\n${bad.join('\n')}`)
    console.log(`${day} is ready: every screen was played and every line has a voice.`)
    return
  }
  if (command === 'voice') { // npm run day voice: records the lines that have no recording yet, today's and the coming days' first, then older days', which play again on an empty day
    const o = outside ?? real(root), today = todayInIndia(o.now ?? new Date())
    const names = readdirSync(`${root}/public/tales`).sort().map((f) => read<TaleFile>(`${root}/public/tales/${f}`))
    await voices(inTurn(names, today), { gemini: o.keys.GEMINI_API_KEY ?? '', groq: o.keys.GROQ_API_KEY ?? '' })
    return
  }
  if (command === 'trial') { // npm run day trial <groq|gemini>: how well one provider checks lines with known answers
    const only = PROVIDERS.filter((p) => p.name === date)
    if (!only.length) throw new Error(`Use: npm run day trial <${PROVIDERS.map((p) => p.name).join('|')}>`)
    const { by, replies } = await withTools(root, outside ?? real(root), false, (t) => askTwice(rule('checker'), VERDICTS, known().map(({ id, line, quote }) => ({ id, line, quote })), t, only))
    const g = grade(known(), replies as Reply[]), passed = passes(g), trust = read<Record<string, string>>(`${root}/work/trusted.json`, {})
    trust[date] = passed ? exam(only[0]) : `failed ${exam(only[0])}`
    save(`${root}/work/trusted.json`, trust)
    console.log(`${by}: ${g.right} of ${g.all} right. Lies accepted: ${g.liesAccepted.length} of ${g.lies}. Overreaches accepted: ${g.tooFarAccepted.length} of ${g.tooFar}. True lines rejected: ${g.trueRejected.length} of ${g.trueLines}.`)
    for (const k of [...g.liesAccepted, ...g.tooFarAccepted, ...g.trueRejected]) console.log(`WRONG on ${k.id} (${k.group}): ${k.line}`)
    console.log(passed ? `${date} may check lines.` : `${date} did NOT pass, so it won't check lines.`)
    return
  }
  if (command === 'quotes') { // npm run check-quotes [story]: opens every source again and looks for every quote
    const web = outside?.web ?? polite(fetch, (ms) => new Promise((go) => setTimeout(go, ms)))
    let bad = 0, good = 0, shut = 0
    const stories = new Map(days(root).flatMap((d) => d.stories.map((s) => [s.id, s] as const))) // a story told on two days is checked once
    for (const s of [...stories.values()].filter((x) => !date || x.id === date)) {
      const texts = await Promise.all(s.sources.map(async ({ url }) => {
        try {
          if (isArticle(url)) { const a = await reopen(url, web); if (!a) throw new Error('nothing there'); return plain(a.text).toLowerCase() }
          const res = await web(url, { signal: AbortSignal.timeout(25_000), headers: { 'user-agent': 'Mozilla/5.0' } })
          // News sites often turn programs away. That says nothing about the page.
          if (!res.ok && ![401, 403, 429, 451].includes(res.status)) throw new Error(`status ${res.status}`)
          return res.ok ? plain(wordsOf(await res.text())).toLowerCase() : ''
        } catch (e) { bad++; console.log(`COULD NOT OPEN  ${url} (${(e as Error).message})`); return null }
      }))
      for (const step of s.steps) if (step.quote) { if (texts[step.from ?? 0] === '') shut++; else if (texts[step.from ?? 0]?.includes(plain(step.quote).toLowerCase())) good++; else { bad++; console.log(`QUOTE NOT FOUND in ${s.id}: "${step.quote}"`) } }
    }
    console.log(`${good} quotes found, ${bad} problems${shut ? `, ${shut} could not be checked because the site turns programs away` : ''}`)
    if (bad) process.exitCode = 1
    return
  }
  if (command === 'facts') { // npm run day facts: looks for one new true story and proves it, so a later run can draw it
    const o = outside ?? real(root), now = o.now ?? new Date(), today = todayInIndia(now), web = o.web ?? polite(fetch, o.sleep), seed = Number(today.replaceAll('-', '')), told = days(root)
    const drawn = readdirSync(`${root}/public/stories`).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)), tries = read<Record<string, number>>(notesOf(root).tried, {})
    const waiting = toTell(told, drawn, tries, today).filter((s) =>  told.some((d) => d.found && d.stories.some((x) => x.id === s.id)))
    const news = waiting.filter((s) => daysOld(s.steps, today) <= NEWS_DAYS).length // old stories can wait, so they don't stop the search for news as soon
    if (news >= WAITING || waiting.length >= WAITING * 2) return console.log(`${waiting.length} new stories already wait to be drawn, so nothing is needed.`)
    // Finished days matter most. While few are ready and proven stories wait, the checker's free requests go to those, and the search goes on once the days are filled.
    const taleDir = `${root}/public/tales`, ready = existsSync(taleDir) ? daysReady(readdirSync(taleDir).map((f) => read<TaleFile>(`${taleDir}/${f}`)), today) : AHEAD
    if (ready < ENOUGH && toTell(told, drawn, tries, today).length) return console.log(`Only ${ready} days are ready, so the free requests are kept for the stories that wait.`)
    const dir = `${root}/work/${today}`, at = (name: string) => `${dir}/${name}.json`
    mkdirSync(dir, { recursive: true })
    const checkers = await findChecker(o)
    if (!checkers.length) throw new Error('No checker passed the test with known answers, so nothing new was made.')
    const used = new Set(told.flatMap((d) => [...linksOf(d), ...d.stories.map((s) => s.id)])), passed = read<string[]>(at('tried'), []) // articles this day is done with, good or bad
    await withTools(root, o, date === 'last', async (t) => {
      if (!existsSync(at('picks'))) {
        const [news, all] = await Promise.all([inTheNews(now, web), unusual(seed, web)])
        const start = (seed * 37) % Math.max(1, all.length), fun = [...all.slice(start), ...all.slice(0, start)].slice(0, FUN_A_DAY)
        console.log(`${news.length} fresh articles and ${all.length} unusual ones`)
        // Topics Parth named are only examples, so one of them joins each day, after the first find of its kind. The rest is what the maker finds.
        const open = read<Omit<Idea, 'about'>[]>(`${root}/maker/topics.json`, []).filter((i) => !used.has(linkTo(i.title))), asked = open[Math.floor(Date.parse(today) / 86_400_000) % open.length] as Omit<Idea, 'about'> | undefined
        const picks = await choose([...news.slice(0, 220), ...fun].filter((i) => !used.has(linkTo(i.title))), told.flatMap((d) => d.stories.map((s) => s.about)), t)
        const found = picks.filter((p) => p.title !== asked?.title), first = found.findIndex((p) => p.kind === asked?.kind)
        save(at('picks'), asked ? found.toSpliced(first + 1, 0, { ...asked, about: '', asked: true }) : found)
      }
      const queue = inOrder(read<Idea[]>(at('picks')).filter((i) => !passed.includes(i.title)))
      let tech = read<Idea[]>(at('picks')).some((i) => passed.includes(i.title) && isTech(i)), tried = 0
      for (const idea of queue) {
        if (tried >= MOST_TRIED) break
        if (passed.includes(idea.title)) continue // the same article can be on two lists
        if (isTech(idea)) { if (tech) continue; tech = true } // one a day is enough
        tried++
        const from = await article(idea.title, web, idea.asked ? Infinity : undefined, idea.focus)
        const story = from && !used.has(from.url) && !mourned(from.text, today) ? await prove(from, idea.kind, t) : null
        passed.push(idea.title); save(at('tried'), passed)
        console.log(`${story ? 'READY ' : 'no    '} ${idea.kind}: ${idea.title}`)
        if (!story) continue
        const day: Day = { date: today, found: true, stories: [{ ...plainStory(story), ...(idea.major && { important: true as const }) }] }, wrong = validateDay(day), out = `${root}/${FACTS}/${story.id}.json`
        if (wrong.length || existsSync(out)) { console.log(`  not saved: ${wrong.join('; ') || 'a story with this name exists'}`); continue }
        save(out, day)
        return
      }
      console.log('No new story passed today. The next run goes on from here.')
    })
    /** Write, check every line, then the last reader. Each step may send it back. */
    async function prove(from: Article, kind: Idea['kind'], t: Tools): Promise<Draft | null> {
      let s = await write(from, kind, today, rule('writer'), t)
      for (let round = 0; s && round < 3; round++) {
        const wrong = await checkLines(s, round, t)
        if (!wrong) return null
        if (wrong.length) {
          console.log(`  back to the writer: ${wrong.join('; ').slice(0, 220)}`)
          s = round < 2 ? await write(from, kind, today, rule('writer'), t, wrong, s) : null
          continue
        }
        const readers = checkers.filter((p) => p.model !== s!.writer) // nobody checks their own writing
        if (!readers.length) return null
        const doubts = await readKind([s], seed + round, rule('kind'), t, readers) ?? await readKind([s], seed + round + 50, rule('kind'), t, readers)
        return doubts ? cutDoubts([s], doubts)[0] ?? null : null
      }
      return null
    }
    /** The lines their quotes don't fully prove. Null when the checker fell for a trap twice, so nothing it said counts. */
    async function checkLines(s: Draft, round: number, t: Tools): Promise<string[] | null> {
      const settled = read<Record<string, { ok: boolean; problem: string }>>(at('settled'), {}), who = checkers.filter((p) => p.model !== s.writer)
      if (!who.length) return null
      for (let attempt = 0; attempt < 2; attempt++) {
        const { lines, key } = buildPacket([s], seed * 10 + round * 2 + attempt, known(), settled)
        if (!lines.length) break
        const { replies } = await askTwice(rule('checker'), VERDICTS, lines, t, who), said = scorePacket(key, replies as unknown as Verdict[])
        if (!said.trusted) { console.log('  the checker fell for a trap'); if (attempt) return null; continue }
        for (const r of said.own) settled[r.mark] = { ok: r.verdict === 'full', problem: r.problem }
        save(at('settled'), settled)
        break
      }
      return marksOf(s).filter((m) => settled[m.mark]?.ok !== true).map((m) => `${m.step < 0 ? 'the premise' : `step ${m.step + 1}`}: "${m.line}" is not fully proved by its quote. ${settled[m.mark]?.problem ?? 'Nobody checked it.'}`)
    }
    return
  }
  throw new Error('Use: npm run day <facts|picture|voice|ready|robot|usage|quotes>, or trial <groq|gemini>')
}
