import { touchy } from './care'

/**
 * Where stories come from: English Wikipedia, which is free to use with credit and needs no key.
 * Its lists of events in India, of what India suddenly reads and of this year's viral moments show what is fresh. The "unusual articles" lists hold the funny ones.
 * An article is a second-hand source, so every step also has to match an exact line of it.
 */
export interface Idea { title: string; kind: 'news' | 'big' | 'fun'; about: string }
export interface Article { title: string; url: string; text: string }

const API = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&'
const AGENT = { 'user-agent': 'daily-news-quiz/1.0' }, WAIT_MS = 25_000, TRIES = 3
/** Wikimedia allows a program that gives no contact address 10 requests a minute (its rate limits page, 29 December 2026). */
const GAP_MS = 6500
/** Slows down only what goes to Wikimedia, and waits as long as it asks. */
export function polite(get: typeof fetch, sleep: (ms: number) => Promise<void>): typeof fetch {
  let queue: Promise<unknown> = Promise.resolve(), free = 0
  return (input, init) => {
    if (!/\.(wikimedia|wikipedia)\.org\//.test(String(input))) return get(input, init)
    const mine = queue.then(async () => {
      await sleep(Math.max(0, free - Date.now()))
      try {
        const res = await get(input, { ...init, signal: AbortSignal.timeout(WAIT_MS) }) // the wait in the queue must not count
        free = Date.now() + (res.status === 429 ? Math.min(120, Math.max(20, Number(res.headers.get('retry-after')) || 0)) * 1000 : GAP_MS)
        return res
      } catch (e) { free = Date.now() + GAP_MS; throw e }
    })
    queue = mine.catch(() => {})
    return mine
  }
}
const FUN = ['Sports', 'Food', 'Science', 'Places and infrastructure', 'Technology, inventions and products', 'Society, economy and law', 'Popular culture, entertainment and the arts']
const NOT_A_STORY = /^(main page|list of|lists of|deaths in|\d{4}$|x{2,}|\.|index of)|:|filmography|discography|^\d{4} in |election|\bparty\b/i
/** Too short to hold six steps, or too long to send. */
const SHORTEST = 1500, LONGEST = 60_000

async function json<T>(url: string, get: typeof fetch): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await get(url, { headers: AGENT })
      if (!res.ok) throw new Error(`status ${res.status}`, { cause: res.status < 500 && res.status !== 429 ? 'final' : undefined })
      return await res.json() as T
    } catch (e) {
      if (attempt === TRIES || (e as Error).cause === 'final') throw e
    }
  }
}
export const linkTo = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('%2C', ',').replaceAll('%3A', ':').replaceAll('%2F', '/')}`
const titleIn = (url: string) => decodeURIComponent(new URL(url).pathname.replace('/wiki/', '')).replaceAll('_', ' ')
export const isArticle = (url: string) => /^https:\/\/en\.wikipedia\.org\/wiki\/[^?#]+$/.test(url)

/** The articles in one of Wikipedia's categories. */
async function inside(name: string, get: typeof fetch): Promise<string[]> {
  type Members = { query: { categorymembers: { title: string }[] } }
  return (await json<Members>(`${API}action=query&list=categorymembers&cmtype=page&cmlimit=500&cmtitle=${encodeURIComponent(`Category:${name}`)}`, get)).query.categorymembers.map((m) => m.title)
}

/**
 * Fresh episodes, newest first: what happened in India in the last three months, what India reads now but didn't read a month ago, and this year's viral moments.
 * The plain list of most read pages was tried on 29 December 2026. It gave "Instagram" and "Aadhaar", which hold no story.
 */
export async function inTheNews(now: Date, get: typeof fetch): Promise<Idea[]> {
  type Top = { items: { articles: { article: string; project: string }[] }[] }
  const read = async (back: number) => {
    const day = new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10).replaceAll('-', '/')
    const { items } = await json<Top>(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top-per-country/IN/all-access/${day}`, get)
    return items[0].articles.filter((a) => a.project === 'en.wikipedia').map((a) => a.article.replaceAll('_', ' '))
  }
  const month = (back: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const got = await Promise.allSettled([inside(`${month(0)} in India`, get), inside(`${month(1)} in India`, get), inside(`${month(2)} in India`, get), read(1), read(2), read(30), inside(`Internet memes introduced in ${month(1).slice(-4)}`, get)])
  const [a, b, c, day1, day2, before, viral] = got.map((g) => (g.status === 'fulfilled' ? g.value : []))
  // Without last month's list everything would look new, so then none of it counts.
  const rising = before.length ? [...day1, ...day2].filter((t) => !before.includes(t)).slice(0, 60) : []
  return describe([...new Set([...a, ...b, ...c, ...rising, ...viral])], 'news', get)
}

/** Important changes: the laws of this year and last year, what India's courts decided, and what India suddenly reads. */
export async function important(now: Date, get: typeof fetch): Promise<Idea[]> {
  const year = now.getUTCFullYear(), lists = [year, year - 1].flatMap((y) => [`${y} in Indian law`, `Acts of the Parliament of India ${y}`])
  const got = await Promise.allSettled([...lists, 'Indian constitutional case law', 'Supreme Court of India cases'].map((name) => inside(name, get)))
  return describe([...new Set(got.flatMap((g) => (g.status === 'fulfilled' ? g.value : [])))], 'big', get)
}

/** Funny true stories of any age, from three of the lists each day. */
export async function unusual(seed: number, get: typeof fetch): Promise<Idea[]> {
  type Links = { query: { pages: { links?: { title: string }[] }[] } }
  const found = await Promise.allSettled([0, 1, 2].map((n) => FUN[(seed + n * 2) % FUN.length]).map((part) => json<Links>(`${API}action=query&prop=links&plnamespace=0&pllimit=500&titles=${encodeURIComponent(`Wikipedia:Unusual articles/${part}`)}`, get)))
  return found.flatMap((f) => (f.status === 'fulfilled' ? (f.value.query.pages[0].links ?? []).map((l) => l.title) : []))
    .filter((t, i, all) => all.indexOf(t) === i && !NOT_A_STORY.test(t) && !touchy(t)).map((title) => ({ title, kind: 'fun', about: '' }))
}

/** Adds the one-line description, 50 titles at a time. */
async function describe(titles: string[], kind: Idea['kind'], get: typeof fetch): Promise<Idea[]> {
  type Said = { query?: { pages: { title: string; description?: string; missing?: boolean }[] } }
  const wanted = titles.filter((t) => !NOT_A_STORY.test(t) && !touchy(t, kind === 'big')), out: Idea[] = []
  for (let i = 0; i < wanted.length; i += 50) {
    const { query } = await json<Said>(`${API}action=query&prop=description&redirects=1&titles=${encodeURIComponent(wanted.slice(i, i + 50).join('|'))}`, get)
    for (const p of query?.pages ?? []) if (!p.missing && !touchy(p.description ?? '', kind === 'big')) out.push({ title: p.title, kind, about: p.description ?? '' })
  }
  return out
}

/** The whole article as plain text, without its lists of links. Null when there is no story in it. */
export async function article(title: string, get: typeof fetch): Promise<Article | null> {
  type Page = { query: { pages: { title: string; extract?: string; missing?: boolean }[] } }
  const { query } = await json<Page>(`${API}action=query&prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`, get)
  const page = query.pages[0]
  if (!page?.extract || page.missing) return null
  const text = page.extract.split(/\n== (?:See also|References|Notes|External links|Further reading|Bibliography) ==/)[0]
  return text.length < SHORTEST || text.length > LONGEST ? null : { title: page.title, url: linkTo(page.title), text }
}
/** The same article again, from its saved link. */
export const reopen = (url: string, get: typeof fetch) => article(titleIn(url), get)
