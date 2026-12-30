import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { PER_DAY, type Day } from '../src/day/types'
import { validateDay } from '../src/day/validateDay'
import { askTwice, PROVIDERS, VERDICTS, WRITERS, type Provider, type Tools } from './ask'
import { HELD_BACK, leftOf, openBudget, readUses } from './budget'
import { grade, passes, type Known, type Reply } from './grade'
import { cutDoubts, readKind } from './kind'
import { buildPacket, marksOf, scorePacket, type Verdict } from './packet'
import { plain } from './page'
import { daysReady, makePicture, NAMES, nextTales, toTell, type TaleFile } from './picture'
import { voices } from './voices'
import { todayInIndia } from '../src/day/loadDay'
import { dayWith, firstTold } from './collection'
import { chooseDay, fresh, type Kept } from './shelf'
import { choose, isTech, linksOf, plainStory, write, type Draft, type Earlier } from './story'
import { playStory } from './testers'
import { article, important, inTheNews, isArticle, linkTo, polite, reopen, unusual, type Article, type Idea } from './wiki'

const RULES = '.claude/skills/make-tomorrow'
/** Stories to have ready of each kind, and how many articles one run may try. Our guesses, to stay inside the free limits. */
const WANTED = { news: 1, big: 1, fun: 1 } as const, MOST_TRIED = 13
/** Funny articles are picked from a new part of the long list each day. */
const FUN_A_DAY = 160
/** A big story may come back after this many days, when enough new things happened in it. Our guess. */
const COMES_BACK = 14
/** Days of picture stories to keep ready. */
const AHEAD = 5
const read = <T>(file: string, fallback?: T): T => {
  if (!existsSync(file)) { if (fallback !== undefined) return fallback; throw new Error(`${file} is missing. Do the step that makes it first.`) }
  return JSON.parse(readFileSync(file, 'utf8'))
}
const save = (file: string, data: unknown) => { writeFileSync(`${file}.new`, `${JSON.stringify(data, null, 2)}\n`); renameSync(`${file}.new`, file) }
/** Changes whenever anything a player could see changes. */
const print = (qs: unknown) => createHash('sha256').update(JSON.stringify(qs)).digest('hex')

/** What a run needs from outside. Tests bring their own. */
export type Outside = Pick<Tools, 'get' | 'sleep' | 'keys' | 'resting'> & { web?: typeof fetch; now?: Date }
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
    get: (mark) => { try { return JSON.parse(readFileSync(`${dir}/${mark}.json`, 'utf8')) } catch { return undefined } }, // missing or damaged: ask again
    set: (mark, replies) => save(`${dir}/${mark}.json`, replies),
  }
  try { return await job({ ...outside, budget, saved, last }) } finally { budget.close() }
}
const days = (root: string) => readdirSync(`${root}/public/days`).map((f) => read<Day>(`${root}/public/days/${f}`))

export async function run([command, date, ...rest]: string[], root = '.', outside?: Outside): Promise<void> {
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
  if (command === 'picture') { // npm run day picture: at most one new picture story, then the coming days are filled with what is ready
    const o = outside ?? real(root), today = todayInIndia(o.now ?? new Date()), files = `${root}/public/stories`, taleDir = `${root}/public/tales`, triedFile = `${root}/work/pictures.json`
    const tales = () => readdirSync(taleDir).map((f) => read<TaleFile>(`${taleDir}/${f}`)), drawn = () => readdirSync(files).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
    const fill = () => { for (const t of nextTales(tales(), drawn(), today)) { save(`${taleDir}/${t.date}.json`, t); console.log(`${t.date} has picture stories: ${t.stories.join(' and ')}`) } }
    mkdirSync(`${root}/work`, { recursive: true }); fill()
    if (daysReady(tales(), today) >= AHEAD) return console.log(`${AHEAD} days are ready, so nothing new is needed.`)
    const tried = read<Record<string, number>>(triedFile, {}), [from] = toTell(days(root), drawn(), tried)
    if (!from) return console.log('No proven story is left to draw.')
    const checkers = await findChecker(o)
    if (!checkers.length) throw new Error('No checker passed the test with known answers, so nothing new was made.')
    const rules = `${rule('picture')}${NAMES}\n# An example of a good reply, about another story\n${readFileSync(`${root}/${RULES}/picture-example.json`, 'utf8')}`
    const made = await withTools(root, o, date === 'last', (t) => makePicture(from, { rules, checker: rule('checker'), kind: rule('kind'), checkers, known: known(), seed: Number(today.replaceAll('-', '')) + (tried[from.id] ?? 0), log: console.log }, t))
    if (made) save(`${files}/${made.id}.json`, made); else save(triedFile, { ...tried, [from.id]: (tried[from.id] ?? 0) + 1 })
    console.log(`${made ? 'READY ' : 'no    '} picture story: ${from.id}`); fill()
    return
  }
  if (command === 'voice') { // npm run day voice: records the lines that have no recording yet, today's and the coming days' first
    const o = outside ?? real(root), today = todayInIndia(o.now ?? new Date())
    const names = readdirSync(`${root}/public/tales`).filter((f) => f.slice(0, -5) >= today).sort().flatMap((f) => read<TaleFile>(`${root}/public/tales/${f}`).stories)
    await voices(names, { gemini: o.keys.GEMINI_API_KEY ?? '', groq: o.keys.GROQ_API_KEY ?? '' })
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
  if (command === 'quotes') { // npm run check-quotes [date]: opens every source again and looks for every quote
    const web = outside?.web ?? polite(fetch, (ms) => new Promise((go) => setTimeout(go, ms)))
    let bad = 0, good = 0
    for (const day of firstTold(days(root)).filter((d) => !date || d.date === date)) for (const s of day.stories) {
      const texts = await Promise.all(s.sources.map(async ({ url }) => {
        try {
          if (isArticle(url)) { const a = await reopen(url, web); if (!a) throw new Error('nothing there'); return plain(a.text).toLowerCase() }
          const res = await web(url, { signal: AbortSignal.timeout(25_000), headers: { 'user-agent': 'Mozilla/5.0' } })
          // News sites often turn programs away. That says nothing about the page.
          if (!res.ok && ![401, 403, 429, 451].includes(res.status)) throw new Error(`status ${res.status}`)
          return ''
        } catch (e) { bad++; console.log(`COULD NOT OPEN  ${url} (${(e as Error).message})`); return null }
      }))
      for (const step of s.steps) if (step.quote) { if (texts[step.from ?? 0]?.includes(plain(step.quote).toLowerCase())) good++; else { bad++; console.log(`QUOTE NOT FOUND in ${s.id}: "${step.quote}"`) } }
    }
    console.log(`${good} quotes found, ${bad} problems`)
    if (bad) process.exitCode = 1
    return
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error('Use: npm run day <make|publish> 2027-01-01, or picture, voice, usage, quotes, trial <groq|gemini>')
  const dir = `${root}/work/${date}`, at = (name: string) => `${dir}/${name}.json`, out = `${root}/public/days/${date}.json`
  mkdirSync(dir, { recursive: true })

  if (command === 'make') { // Safe to run again: every reply is saved, so it goes on from where it stopped.
    if (existsSync(out)) throw new Error(`${date} is already published.`)
    const o = outside ?? real(root), web = o.web ?? polite(fetch, o.sleep), last = rest[0] === 'last', seed = Number(date.replaceAll('-', ''))
    // Only a service that passes the test with known answers may check a day. Nobody checks their own writing.
    const checkers = await findChecker(o)

    const told = days(root), used = new Set(told.flatMap((d) => [...linksOf(d), ...d.stories.map((s) => s.id)])), shelfFile = `${root}/work/stories.json`
    const shelf = () => fresh(read<Kept[]>(shelfFile, []), date, used)
    /** The last time a story from this page was in the game. */
    const before = (url: string, among = told) => among.filter((d) => linksOf(d).includes(url)).sort((a, b) => a.date.localeCompare(b.date)).pop()
    /** A page is free when it was never told, or when enough days passed for a new chapter. A funny story comes once, and so does one that waits on the shelf. */
    const free = (url: string, kind: Idea['kind']) => {
      if (shelf().some((k) => k.story.sources.some((s) => s.url === url))) return false
      const day = before(url)
      if (told.some((d) => d.date < '2001' && linksOf(d).includes(url))) return false // the backup day can play at any time
      return !day || (kind !== 'fun' && Date.parse(date) - Date.parse(day.date) >= COMES_BACK * 86_400_000)
    }
    const earlier = (url: string): Earlier | undefined => {
      const day = before(url, firstTold(told)), s = day?.stories.find((x) => x.sources.some((y) => y.url === url))
      return day && s && { on: day.date, cards: s.steps.map((x) => x.card), chapter: (s.chapter ?? 1) + 1 }
    }
    const passed = read<string[]>(at('tried'), []) // articles this day is done with, good or bad
    const done = (title: string) => { passed.push(title); save(at('tried'), passed) }

    const work = withTools(root, o, last, async (t) => {
      if (!checkers.length) throw new Error('No checker passed the test with known answers, so nothing new was made.')
      if (!existsSync(at('picks'))) {
        const now = o.now ?? new Date(), [news, big, all] = await Promise.all([inTheNews(now, web), important(now, web), unusual(seed, web)])
        const start = (seed * 37) % Math.max(1, all.length), fun = [...all.slice(start), ...all.slice(0, start)].slice(0, FUN_A_DAY)
        const ideas = [...news.slice(0, 220), ...big.slice(0, 160), ...fun].filter((i) => free(linkTo(i.title), i.kind))
        console.log(`${news.length} fresh articles, ${big.length} about laws, money and the world, ${all.length} unusual ones`)
        // Topics Parth named are only examples, so one of them joins each day, after the first find of its kind. The rest is what the maker finds.
        const open = read<Omit<Idea, 'about'>[]>(`${root}/maker/topics.json`, []).filter((i) => free(linkTo(i.title), i.kind)), asked = open[Math.floor(Date.parse(date) / 86_400_000) % open.length] as Omit<Idea, 'about'> | undefined
        const picks = await choose(ideas, days(root).flatMap((d) => d.stories.map((s) => s.about)), t)
        const found = picks.filter((p) => p.title !== asked?.title), first = found.findIndex((p) => p.kind === asked?.kind)
        save(at('picks'), asked ? found.toSpliced(first + 1, 0, { ...asked, about: '', asked: true }) : found)
      }
      const picks = read<Idea[]>(at('picks')), queue = picks.filter((i) => !passed.includes(i.title))
      let tech = picks.some((i) => passed.includes(i.title) && isTech(i)), tried = 0
      const turns = { fun: 0, news: 0, big: 0 }
      const have = (kind: Idea['kind']) => shelf().filter((k) => k.story.kind === kind).length
      while (queue.length && tried < MOST_TRIED) {
        // The kind we are shortest of goes first, then the one with the fewest tries in this run, so every kind gets its turn. When one kind runs out, the others fill the day.
        const short = (['fun', 'news', 'big'] as const).filter((k) => (have(k) < WANTED[k] || shelf().length < PER_DAY) && queue.some((i) => i.kind === k)).sort((a, b) => have(a) - have(b) || turns[a] - turns[b])[0]
        if (!short) break
        const [idea] = queue.splice(queue.findIndex((i) => i.kind === short), 1)
        if (passed.includes(idea.title)) continue // the same article can be on two lists
        if (isTech(idea)) { if (tech) continue; tech = true } // one a day is enough
        tried++; turns[short]++
        const from = await article(idea.title, web, idea.asked ? Infinity : undefined, idea.focus)
        const story = from && free(from.url, idea.kind) ? await makeStory(from, idea.kind, t) : null
        if (story) save(shelfFile, [...read<Kept[]>(shelfFile, []), { story, since: date }])
        console.log(`${story ? 'READY ' : 'no    '} ${idea.kind}: ${idea.title}`)
        done(idea.title)
      }
    })
    /** Write, play, check every line, then the last reader. Each step may send it back once. */
    async function makeStory(from: Article, kind: Idea['kind'], t: Tools): Promise<Draft | null> {
      const big = kind === 'big', rules = big ? `${rule('writer')}${rule('important')}` : rule('writer')
      const was = earlier(from.url)
      let s = await write(from, kind, date, rules, t, [], undefined, was)
      for (let round = 0; s && round < 3; round++) {
        const again = async (why: string[]) => { console.log(`  back to the writer: ${why.join('; ').slice(0, 220)}`); return round < 2 ? write(from, kind, date, rules, t, why, s!, was) : null }
        const played = await playStory(s, from, seed + round, t)
        if (!played) return null
        if (!played.ok) { s = await again([played.why, ...played.unclear]); continue }
        const wrong = await checkLines(s, round, t)
        if (!wrong) return null
        if (wrong.length) { s = await again(wrong); continue }
        const readers = checkers.filter((p) => p.model !== s!.writer)
        if (!readers.length) return null
        if (big) { // Important news has a reader of its own, who looks only for a side taken. Any doubt sends it back.
          const meter: { bias?: number } = {}
          const sided = await readKind([s], seed + round, rule('fair'), t, readers, meter) ?? await readKind([s], seed + round + 50, rule('fair'), t, readers, meter)
          if (sided) { console.log(`  bias meter: ${meter.bias} of 100`); appendFileSync(`${root}/maker/log.jsonl`, `${JSON.stringify({ date, story: s.id, bias: meter.bias })}\n`) }
          s = { ...s, bias: meter.bias }
          if (!sided) return null
          if (sided.length) { s = await again(sided.map((d) => `${d.step < 0 ? 'the story' : `the note of step ${d.step + 1}`} is not fair to everyone: ${d.problem}`)); continue }
        }
        const doubts = await readKind([s], seed + round, rule('kind'), t, readers) ?? await readKind([s], seed + round + 50, rule('kind'), t, readers)
        if (big && doubts?.length) return null
        const [left] = doubts ? cutDoubts([s], doubts) : []
        return left ? { ...left, easy: played.easy, tell: played.tell } : null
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
        const { by, replies } = await askTwice(rule('checker'), VERDICTS, lines, t, who)
        const said = scorePacket(key, replies as unknown as Verdict[])
        appendFileSync(`${root}/maker/log.jsonl`, `${JSON.stringify({ date, story: s.id, checker: by, trusted: said.trusted, traps: said.traps, missed: said.missed.map((m) => m.line), failed: said.own.filter((r) => r.verdict !== 'full').map((r) => ({ line: r.line, problem: r.problem })) })}\n`)
        if (!said.trusted) { console.log('  the checker fell for a trap'); if (attempt) return null; continue }
        for (const r of said.own) settled[r.mark] = { ok: r.verdict === 'full', problem: r.problem }
        save(at('settled'), settled)
        break
      }
      return marksOf(s).filter((m) => settled[m.mark]?.ok !== true).map((m) => `${m.step < 0 ? 'the premise' : `step ${m.step + 1}`}: "${m.line}" is not fully proved by its quote. ${settled[m.mark]?.problem ?? 'Nobody checked it.'}`)
    }

    // A used-up limit stops the work, but not the stories that are ready.
    let stopped: Error | null = null
    try { await work } catch (e) { stopped = e as Error; console.log(`Stopped: ${stopped.message}`) }
    // For tomorrow one fresh story is enough, and the collection fills the rest. With nothing fresh, the last try makes the whole day from the collection.
    const soon = Date.parse(`${date}T00:00:00+05:30`) - (o.now ?? new Date()).getTime() < 86_400_000
    const news = chooseDay(shelf(), date, 1, days(root).filter((d) => d.date < date).sort((a, b) => a.date.localeCompare(b.date)).pop()?.stories.map((s) => s.domain)) ?? []
    const chosen = soon && (news.length || last) ? dayWith(news, days(root), date) : news
    if (chosen.length < PER_DAY) { console.log(`Only ${news.length} fresh stories are ready for ${date}. Run it again later. Nothing is published.`); if (stopped) throw stopped; return }
    const day: Day = { date, stories: chosen.map(plainStory) }, wrong = validateDay(day)
    if (wrong.length) throw new Error(wrong.join('\n'))
    save(at('day'), { made: print(day), day })
    save(at('fresh'), news.length)
    writeFileSync(`${dir}/review.md`, `# ${date}\n${chosen.map((s) => `\n## ${s.question}\n${s.about}. ${s.age}. ${s.easy === undefined ? 'From our collection.' : `Written by ${s.writer}. Blind testers put ${s.easy} of 24 cards right, and ${s.tell} of 4 would tell a friend.`}${s.bias === undefined ? '' : ` Bias meter: ${s.bias} of 100.`}\n\n${s.steps.map((x, i) => `${i + 1}. ${x.link ? `*${x.link}* ` : ''}**${x.card}** (${x.when}) ${x.note}\n${x.quote ? `   - “${x.quote}”` : ''}`).join('\n')}\n\n[${s.sources[0].title}](${s.sources[0].url})\n`).join('')}`)
    console.log(`${date} is ready, ${news.length} fresh: ${chosen.map((s) => s.about).join(' | ')}. ${shelf().length - news.length} more on the shelf.`)
  } else if (command === 'publish') {
    const { made, day } = read<{ made: string; day: Day }>(at('day'))
    if (made !== print(day) || validateDay(day).length) throw new Error('The day changed after its checks. Make it again.')
    if (existsSync(out)) {
      if (print(read(out)) === made) return console.log(`${out} is already saved, nothing to do.`)
      throw new Error(`A different ${out} already exists. It is never overwritten.`)
    }
    save(out, day)
    console.log(`Saved public/days/${date}.json`)
  } else throw new Error(`Unknown command: ${command}`)
}
