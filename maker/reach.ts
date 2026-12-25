import { open } from './cli'
import { FEEDS, LISTS, parseFeed, parsePib, type Headline } from './collect'
import { isOfficial, isRealPage, plain } from './page'

/** Whether one of our news sites can be used from the computer this runs on. */
export interface Row { name: string; ok: boolean; says: string }

/** PIB's list starts empty after midnight in India. This older story, already used in the game, shows whether PIB opens at all. */
const OLDER_PIB = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2349934'

const why = (e: unknown): string => {
  const { message, cause } = e as Error & { cause?: { code?: string } }
  return cause?.code ? `${message} (${cause.code})` : message
}

/** Opens each site's list and then its first story, the same way a real day does. */
export function checkSites(get: typeof fetch, month: number, day: number): Promise<Row[]> {
  const sites = [
    ...FEEDS.map((f) => ({ name: f.name as string, urls: [f.url as string], read: f.kind === 'pib' ? parsePib : parseFeed, mayBeEmpty: false })),
    ...LISTS.map((l) => ({ name: l.name, urls: l.urls(month, day), read: (page: string) => l.read(page, month, day), mayBeEmpty: l.topic === 'This day in history' })),
  ]
  return Promise.all(sites.map(async ({ name, urls, read, mayBeEmpty }): Promise<Row> => {
    let found: Headline[], noneYet = false
    try {
      found = urls.length ? (await Promise.all(urls.map(async (u) => {
        const { html } = await open(u, get)
        noneYet ||= read === parsePib && /No Release Found/i.test(html)
        return read(html)
      }))).flat() : read('')
    } catch (e) { return { name, ok: false, says: `list: ${why(e)}` } }
    if (!found.length && !noneYet) return { name, ok: mayBeEmpty, says: mayBeEmpty ? 'list opened, nothing for this date' : 'list opened, but had no stories in it' }
    const count = found.length ? `${found.length} found` : 'none yet today', which = found.length ? 'first story' : 'older story'
    try {
      const page = await open(found[0]?.url ?? OLDER_PIB, get)
      const text = plain(page.html)
      if (!isOfficial(page.url)) return { name, ok: false, says: `${count}, ${which}: left the official site` }
      if (!isRealPage(text)) return { name, ok: false, says: `${count}, ${which}: nothing there` }
      return { name, ok: true, says: `${count}, ${which} opened (${text.length} letters)` }
    } catch (e) { return { name, ok: false, says: `${count}, ${which}: ${why(e)}` } }
  }))
}

/** A line GitHub shows on the run's page, where anyone can read it. */
export const note = ({ name, ok, says }: Row): string =>
  `::${ok ? 'notice' : 'error'} title=${name}::${says.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`
