import { keep } from './collect'

/**
 * Currents shows what the papers in India are writing about, so big stories get picked first. It only points: every fact still comes from an official page.
 * Its headlines are compared here in code and then thrown away. They are never saved, shown to players or sent to an AI, because its docs say AI summaries need separate terms (25 December 2026).
 * Free plan: 250 requests a day, 20 headlines each. We use 6 a run, because the free plan has no more headlines after that.
 */
const LATEST = 'https://api.currentsapi.services/v1/latest-news?language=en&country=IN&page_size=20&page_number=', PAGES = 6, WAIT_MS = 20_000
const SAYS: Record<number, string> = { 401: 'the key was refused. Check CURRENTS_API_KEY in .env.local', 429: "today's free limit is used up" }

export async function bigHeadlines(key: string, get: typeof fetch = fetch): Promise<string[]> {
  const pages = await Promise.all(Array.from({ length: PAGES }, async (_, i) => {
    const res = await get(`${LATEST}${i + 1}`, { signal: AbortSignal.timeout(WAIT_MS), headers: { authorization: `Bearer ${key}`, 'user-agent': 'Mozilla/5.0' } })
    if (!res.ok) throw new Error(SAYS[res.status] ?? `status ${res.status}`)
    const news = (await res.json().catch(() => null) as { news?: { title?: unknown }[] } | null)?.news
    if (!Array.isArray(news) || news.some((n) => typeof n?.title !== 'string')) throw new Error('its reply was not in the usual form')
    return news.map((n) => n.title as string)
  }))
  return [...new Set(pages.flat())].filter(keep)
}

const EVERYDAY = new Set(('india indian indias national government ministry minister centre state states year years month week today first last says said announces announced launch launches launched ' +
  'conducts successful successfully plan plans scheme programme project about after before over under from with into this that these their will have more than what when where which your during against between new news world global international people review report ' +
  'january february march april june july august september october november december christmas diwali holi festival holiday').split(' '))
/** The words that say what a headline is about. Plurals count as the same word. */
export const telling = (title: string) => new Set(title.toLowerCase().split(/[^\p{L}-]+/u).filter((w) => w.length > 3 && !EVERYDAY.has(w)).map((w) => w.replace(/s$/, '')))

/** Two shared telling words is a guess, so it only moves a story up. It never decides alone. */
export function isBig(title: string, headlines: string[]): boolean {
  const mine = telling(title)
  return headlines.some((h) => [...telling(h)].filter((w) => mine.has(w)).length >= 2)
}
