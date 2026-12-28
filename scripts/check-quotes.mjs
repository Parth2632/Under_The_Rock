// Opens every source link in every day and checks that the quoted line is really on the page.
// Run: npm run check-quotes            or for one day: npm run check-quotes 2026-12-27
// It needs the internet, so it isn't part of npm test.
import { readdirSync, readFileSync } from 'node:fs'
import { plain } from '../maker/page.ts'

const WAIT_MS = 25_000
const only = process.argv[2]
const quotes = new Map() // link -> quotes, so each page is opened once
for (const file of only ? [`${only}.json`] : readdirSync('public/days')) {
  for (const q of JSON.parse(readFileSync(`public/days/${file}`, 'utf8')).questions) {
    for (const s of [q.factSource, ...(q.hook ? [q.hook.source] : []), ...q.story.map((line) => line.source), ...[...q.accepted, ...q.wrong].flatMap((a) => a.sources ?? [])]) {
      if (!quotes.has(s.url)) quotes.set(s.url, new Set())
      quotes.get(s.url).add(s.quote)
    }
  }
}

let bad = 0, good = 0
await Promise.all([...quotes].map(async ([url, wanted]) => {
  let page
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(WAIT_MS), headers: { 'user-agent': 'Mozilla/5.0' } })
    if (!res.ok) throw new Error(`status ${res.status}`)
    page = plain(await res.text())
  } catch (e) {
    bad += wanted.size
    console.log(`COULD NOT OPEN  ${url}  (${e.message})`)
    return
  }
  for (const quote of wanted) {
    if (page.includes(plain(quote))) good++
    else { bad++; console.log(`QUOTE NOT FOUND ${url}\n                "${quote}"`) }
  }
}))
console.log(`${good} quotes found, ${bad} not, on ${quotes.size} pages`)
process.exitCode = bad ? 1 : 0
