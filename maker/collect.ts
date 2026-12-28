import { BANNED } from '../src/day/banned'
import type { Topic } from '../src/day/types'
import { plain } from './page'

/** news must be fresh. big is older news from the shelf. always is a page that stays true. */
export type Kind = 'news' | 'big' | 'always'
export interface Headline { title: string; url: string; posted: string | null }

export const FEEDS = [
  { name: 'PIB (India)', url: 'https://www.pib.gov.in/allRel.aspx?reg=3&lang=1', kind: 'pib', topic: 'India' },
  { name: 'RBI (money)', url: 'https://www.rbi.org.in/pressreleases_rss.xml', kind: 'feed', topic: 'Money and you' },
  { name: 'UN News (world)', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml', kind: 'feed', topic: 'World' },
  { name: 'NASA (science)', url: 'https://www.nasa.gov/news-release/feed/', kind: 'feed', topic: 'Science and tech' },
] as const

const tag = (xml: string, name: string): string => {
  const found = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(xml)
  return found ? plain(found[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')) : ''
}
const day = (when: string): string | null => {
  const d = new Date(when)
  return when && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : null
}

export const parseFeed = (xml: string): Headline[] =>
  (xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [])
    .map((item) => ({ title: tag(item, 'title'), url: tag(item, 'guid').startsWith('https://news.un.org') ? tag(item, 'guid') : tag(item, 'link'), posted: day(tag(item, 'pubDate')) }))
    .filter((h) => h.title && h.url)

/** PIB's own English feed is empty, so this reads its list page. */
export const parsePib = (html: string): Headline[] =>
  [...html.matchAll(/PRID=(\d+)[^>]*>\s*([^<]{10,})/g)]
    .map(([, id, title]) => ({ title: plain(title), url: `https://www.pib.gov.in/PressReleasePage.aspx?PRID=${id}`, posted: null }))

// No jokes about harm or loss, so these stories never reach the drafting step.
export const SAD = /\b(dead|dies|died|death|deaths|deadly|kill|killed|killing|attack|attacks|war|war-torn|frontlines?|troops|militar\w*|ceasefire|humanitarian|wars|conflict|terror\w*|blast|crash\w*|shoot\w*|assassin\w*|war-ravaged|accident|tragedy|disaster|famine|hunger|starv\w*|rape|abuse|assault|violence|victims?|martyr\w*|condol\w*|mourn\w*|tributes?|suicide|displace\w*|refugees?|genocide|massacre|hostage|ebola|outbreak|cyclones?|typhoons?|casualt\w*|floods?|flooding|earthquakes?|landslides?|tsunami|crackdown|repression|riot\w*)\b/i
/** Ministers greeting people isn't news, and named figures can't appear in the game. */
export const keep = (title: string): boolean => !SAD.test(title) && !BANNED.test(title) && !/^PM\b|\bgreets?\b|\bgreetings\b/i.test(title)

// Office notices with nothing to ask about.
const DULL = /\b((vice-)?president|ministers?|governor|secretary-general|dignitaries|inaugurat\w*|felicitat\w*|presides|appoints|samaroha|conclave|mou|year[- ]end review|declaration of result|auctions?|statistical supplement|money market|reserve money|treasury bills?|government stock|underwriting|bulletin|cut-off|imposes monetary penalty|directions under section)\b/i
export const isDull = (title: string): boolean => DULL.test(title)

/** Everyday RBI pages, checked by hand on 25 December 2026. RBI's news is mostly notices for banks. */
const RBI_FAQS: Headline[] = [
  ['60', 'How NEFT money transfers work'], ['65', 'How RTGS money transfers work'], ['126', 'Prepaid wallets and cards'],
  // Not 157, about the 2,000 rupee note: branches stopped swapping them in 2023, but the page still tells you to go there.
].map(([id, title]) => ({ title, url: `https://www.rbi.org.in/Scripts/FAQView.aspx?Id=${id}`, posted: null }))

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const links = (html: string, wanted: RegExp): Headline[] => [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]{0,300}?)<\/a>/gi)]
  .map(([, url, title]) => ({ title: plain(title), url, posted: null })).filter((h) => h.title && wanted.test(h.url))

/** Handled with care, so left to a person. */
export const CARE = /\b(caste|castes|tribes?|tribal|religio\w*|minorit\w*|untouchab\w*|emergency|anglo-indian)\b/i

/** Official pages for the topics that have no news feed. */
export const LISTS: { name: string; topic: Topic; urls: (month: number, day: number) => string[]; read: (page: string, month: number, day: number) => Headline[] }[] = [
  { name: 'NOAA ocean facts', topic: 'Fun', urls: () => ['https://oceanservice.noaa.gov/facts/oceanfacts-basics.html', 'https://oceanservice.noaa.gov/facts/oceanfacts-oceanlife.html'],
    read: (page) => links(page, /^https:\/\/oceanservice\.noaa\.gov\/facts\/[^/]+\.html$/).filter((h) => h.title.endsWith('?')) },
  { name: 'RBI questions and answers', topic: 'Money and you', urls: () => [], read: () => RBI_FAQS },
  { name: 'Constitution of India', topic: 'Politics and civics', urls: () => ['https://www.constitutionofindia.net/read/'],
    read: (page) => links(page, /^https:\/\/www\.constitutionofindia\.net\/articles\//).filter((h) => !CARE.test(h.title)) },
  { name: 'NASA history', topic: 'This day in history',
    urls: (month, day) => ['', 'This Week in NASA History '].flatMap((start) => [MONTHS[month - 1], `${MONTHS[month - 1].slice(0, 3)}.`].map((m) => `https://www.nasa.gov/wp-json/wp/v2/search?per_page=100&_fields=title,url&search=${encodeURIComponent(`${start}${m} ${day}`)}`)),
    // The title must name this very day and an old year. Photos and weekly reports name a day too, but nothing happened on it.
    read: (page, month, day) => (JSON.parse(page) as { title: string; url: string }[]).map((h) => ({ title: plain(h.title), url: h.url, posted: null }))
      .filter((h) => Number(new RegExp(`\\b${MONTHS[month - 1].slice(0, 3)}[a-z]*\\.? ${day},? ((?:19|20)\\d\\d)\\b`, 'i').exec(h.title)?.[1] ?? 9999) < 2016 && /^this week in nasa history|^[a-z]+\.? \d{1,2}, \d{4}:/i.test(h.title)) },
  { name: 'Nobel Prize birthdays', topic: 'This day in history', urls: () => ['https://api.nobelprize.org/2.1/laureates?limit=1200'],
    // Covers 333 of 366 dates. Peace winners are left out, because many are political figures.
    read: (page, month, day) => (JSON.parse(page) as { laureates: Laureate[] }).laureates.flatMap((l) => {
      const [year, m, d] = (l.birth?.date ?? '').split('-').map(Number), prize = l.nobelPrizes[0]
      if (m !== month || d !== day || !l.knownName || !l.fileName || l.nobelPrizes.some((p) => p.category.en === 'Peace')) return []
      const kind = { 'Physiology or Medicine': 'medicine', 'Economic Sciences': 'economic-sciences' }[prize.category.en] ?? prize.category.en.toLowerCase()
      return [{ title: `${day} ${MONTHS[month - 1]} ${year}: ${l.knownName.en} was born, who won the ${prize.awardYear} Nobel Prize for ${prize.category.en} ${prize.motivation?.en ?? ''}`.trim(),
        url: `https://www.nobelprize.org/prizes/${kind}/${prize.awardYear}/${l.fileName}/facts/`, posted: null }]
    }) },
]
interface Laureate { knownName?: { en: string }; fileName?: string; birth?: { date: string }; nobelPrizes: { awardYear: string; category: { en: string }; motivation?: { en: string } }[] }
