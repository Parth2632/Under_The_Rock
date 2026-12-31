import type { Lang } from '../src/story/words'
import { missing, speakStory, type Keys } from './speak'

/** One request reads about this many lines well. */
const MOST = 45
/** Whose lines are recorded first: today's stories and the coming ones, then the older ones, because an empty day plays those again. */
export const inTurn = (days: { date: string; stories: string[] }[], today: string): string[] => [...days.filter((d) => d.date >= today), ...days.filter((d) => d.date < today)].flatMap((d) => d.stories)
/** Puts small jobs together, because each request counts, and never splits a story. */
export function jobs(names: string[], count: (name: string, lang: Lang) => number): { name: string; lang: Lang }[] {
  const out: { name: string; lang: Lang; n: number }[] = []
  for (const name of [...new Set(names)]) for (const lang of ['hi', 'en'] as const) {
    const n = count(name, lang), room = out.findLast((j) => j.lang === lang)
    if (!n) continue
    if (room && room.n + n <= MOST) { room.name += `+${name}`; room.n += n } else out.push({ name, lang, n })
  }
  return out.map(({ name, lang }) => ({ name, lang }))
}
/** Records until everything is there or today's free limit is used up. What is missing stays silent and is tried again next time. */
export async function voices(stories: string[], keys: Keys, speak = speakStory, count = (n: string, l: Lang) => missing(n, l).length): Promise<void> {
  let failed = 0
  for (const { name, lang } of jobs(['host', ...stories], count)) {
    try { const r = await speak(name, lang, keys); failed = 0; console.log(`${lang} ${name}: ${r.kept} recorded, ${r.bad.length} did not sound right`) }
    catch (e) { console.log(`${lang} ${name}: ${(e as Error).message}`); if (++failed === 2) return console.log('The free voice limit is probably used up. The next run goes on from here.') }
  }
}
