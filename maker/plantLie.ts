const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const OPPOSITES: [RegExp, string][] = [
  [/\bmore than\b/, 'fewer than'], [/\bat least\b/, 'at most'], [/\brose\b/, 'fell'], [/\bonly\b/, 'more than'], [/\bfirst\b/, 'last'],
  [/\bis\b/, 'is not'], [/\bare\b/, 'are not'], [/\bwas\b/, 'was not'], [/\bwere\b/, 'were not'], [/\bcan\b/, 'cannot'], [/\bmust\b/, 'need not'],
]
export interface Lie { text: string; change: 'number' | 'month' | 'meaning' }

/** Changes one thing in a true line, so we already know it is false. The same seed always makes the same lie. */
export function plantLie(fact: string, seed: number): Lie | null {
  const lies: Lie[] = []
  const swap = (at: number, old: string, now: string, change: Lie['change']) => lies.push({ text: fact.slice(0, at) + now + fact.slice(at + old.length), change })

  for (const m of fact.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    // Move one digit by 1 to 8, so the number always changes and never gains a leading zero.
    const at = seed % m[0].replace(/\D.*$/, '').length
    const digit = Number(m[0][at])
    const next = at === 0 ? ((digit + (seed % 8)) % 9) + 1 : (digit + 1 + (seed % 8)) % 10
    const now = m[0].slice(0, at) + next + m[0].slice(at + 1)
    if (now !== m[0]) swap(m.index, m[0], now, 'number')
  }
  for (const m of fact.matchAll(new RegExp(`\\b(${MONTHS.join('|')})\\b`, 'g'))) swap(m.index, m[0], MONTHS[(MONTHS.indexOf(m[0]) + 1 + (seed % 11)) % 12], 'month')
  for (const [find, now] of OPPOSITES) {
    const m = find.exec(fact)
    // "Whether it is" and "whether it is not" mean the same, so that would not be a lie.
    if (m && !/\b(whether|if)\b/i.test(fact.slice(0, m.index))) swap(m.index, m[0], now, 'meaning')
  }
  return lies.length > 0 ? lies[seed % lies.length] : null
}
