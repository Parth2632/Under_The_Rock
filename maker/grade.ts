export interface Known { id: string; line: string; quote: string; group: string }
export interface Reply { id: string; verdict: string }

/** Marks a checker against the locked answer key. A missing reply counts as a wrong one either way. */
export function grade(known: Known[], replies: Reply[]) {
  const said = new Map(replies.map((r) => [r.id, r.verdict]))
  const caught = (k: Known) => ['partly', 'no'].includes(said.get(k.id) ?? '')
  const part = (name: string) => known.filter((k) => k.group.startsWith(name))
  const bad = known.filter((k) => k.group !== 'true')
  return {
    liesAccepted: part('lie').filter((k) => !caught(k)), lies: part('lie').length,
    tooFarAccepted: part('too far').filter((k) => !caught(k)), tooFar: part('too far').length,
    trueRejected: part('true').filter((k) => said.get(k.id) !== 'full'), trueLines: part('true').length,
    right: known.filter((k) => (bad.includes(k) ? caught(k) : said.get(k.id) === 'full')).length, all: known.length,
  }
}

/** Parth raised the last limit from 2 to 3 on 25 December 2026: a true line turned down only gets rewritten. The first two let false lines through, so they stay.
 * Raised to 4 on 28 December 2026, together with reading every line twice: that catches more false lines and turns down one more true one. */
export const passes = (g: ReturnType<typeof grade>): boolean => g.liesAccepted.length === 0 && g.tooFarAccepted.length <= 1 && g.trueRejected.length <= 4
