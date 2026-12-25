const entities: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', apos: "'", lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', ndash: '-', mdash: '-', lt: '<', gt: '>' }

/** A page's words, with the same quotes, dashes and spaces every time, so a quote can be compared exactly. */
export const plain = (html: string): string => html
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
  .replace(/&([a-z]+);/gi, (all: string, name: string) => entities[name.toLowerCase()] ?? all)
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/\s+/g, ' ')
  .replace(/ ([.,;:)])/g, '$1')
  .trim()

const OFFICIAL = [
  'gov.in', 'nic.in', 'gov', 'rbi.org.in', 'dicgc.org.in', 'un.org', 'who.int', 'wmo.int', 'esa.int', 'unesco.org', 'worldbank.org', 'imf.org',
  'nobelprize.org', 'history.aip.org', 'constitutionofindia.net', 'si.edu',
]
/** Only https pages on sites we chose. "pib.gov.in.example.com" is not one of them. */
export function isOfficial(url: string): boolean {
  try {
    const { protocol, hostname, username } = new URL(url)
    return protocol === 'https:' && !username && OFFICIAL.some((site) => hostname === site || hostname.endsWith(`.${site}`))
  } catch { return false }
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const iso = (d: string, m: string, y: string) => `${y}-${String(MONTHS.indexOf(m.slice(0, 3).toLowerCase()) + 1).padStart(2, '0')}-${d.padStart(2, '0')}`

/** The day a page says it was posted, or null. Only trusts a clear "posted" line, never a date inside the story. */
export function postedOn(text: string): string | null {
  const month = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
  const pib = new RegExp(`(\\d{1,2}) ${month} (\\d{4}) \\d{1,2}:\\d{2} ?[AP]M by PIB`, 'i').exec(text)
  if (pib) return iso(pib[1], pib[2], pib[3])
  const rbi = new RegExp(`\\bDate ?: ?${month} (\\d{1,2}), (\\d{4})`, 'i').exec(text)
  return rbi ? iso(rbi[2], rbi[1], rbi[3]) : null
}

/** Some sites send an empty page, or a "not found" page that claims to be fine. */
export const isRealPage = (text: string): boolean => text.length > 500 && !/page not found|error 404|access denied/i.test(text.slice(0, 300))
