// Lists common English words that look like a typo of a listed answer.
// The game asks "Did you mean…?" for these instead of quietly changing them.
// Run after adding or editing a day: npm run real-words
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { editDistance } from '../src/judge/editDistance.ts'

const all = createRequire(import.meta.url)('wordlist-english')
const common = new Set([10, 20, 35, 40].flatMap((n) => all[`english/${n}`] ?? []).map((w) => w.toLowerCase()).filter((w) => /^[a-z]{4,}$/.test(w)))

const listed = new Set()
for (const file of readdirSync('public/days')) {
  for (const q of JSON.parse(readFileSync(`public/days/${file}`, 'utf8')).questions) {
    for (const phrase of [...[...q.accepted, ...q.wrong].flatMap((a) => a.match), ...Object.values(q.also ?? {}).flat()]) {
      for (const w of phrase.toLowerCase().split(/[^a-z]+/)) if (w.length >= 4) listed.add(w)
    }
  }
}
const close = [...common].filter((w) => [...listed].some((l) => l !== w && l[0] === w[0] && Math.abs(l.length - w.length) <= 2 && editDistance(w, l) <= (l.length >= 8 ? 2 : 1)))
const words = [...new Set(['load', ...close])].sort() // "load" is used by the tests
writeFileSync('src/judge/realWords.json', JSON.stringify(words) + '\n')
console.log(`${words.length} look-alike words, from ${common.size} common words and ${listed.size} listed ones`)
