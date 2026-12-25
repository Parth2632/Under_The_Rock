import { BANNED } from '../src/day/banned'
import { plain } from './page'

export interface Headline { title: string; url: string; posted: string | null }

export const FEEDS = [
  { name: 'PIB (India)', url: 'https://www.pib.gov.in/allRel.aspx?reg=3&lang=1', kind: 'pib' },
  { name: 'RBI (money)', url: 'https://www.rbi.org.in/pressreleases_rss.xml', kind: 'feed' },
  { name: 'UN News (world)', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml', kind: 'feed' },
  { name: 'NASA (science)', url: 'https://www.nasa.gov/news-release/feed/', kind: 'feed' },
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
const SAD = /\b(dead|dies|died|death|deaths|deadly|kill|killed|killing|attack|attacks|war|war-torn|wars|conflict|terror\w*|blast|crash\w*|shoot\w*|assassin\w*|war-ravaged|accident|tragedy|disaster|famine|hunger|starv\w*|rape|abuse|assault|violence|victims?|martyr\w*|condol\w*|mourn\w*|tributes?|suicide|displace\w*|refugees?|genocide|massacre|hostage|ebola|outbreak|crackdown|repression|riot\w*)\b/i
/** Ministers greeting people isn't news, and named figures can't appear in the game. */
export const keep = (title: string): boolean => !SAD.test(title) && !BANNED.test(title) && !/^PM\b|\bgreets?\b|\bgreetings\b/i.test(title)
