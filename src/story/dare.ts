import type { StoryFile } from './types'
import type { Lang } from './words'

/* A result to send to a friend. It gives no answer away, and the link holds only a score and a day. */
const SAYS = {
  en: { top: 'Under the Rock: I became real people from the news.', score: (n: number, of: number) => `I guessed what they really did ${n} out of ${of} times.`, ask: 'Can you beat me?', friend: (n: number, of: number) => `Your friend got ${n} out of ${of}. Can you beat that?`, won: (a: number, b: number) => `You beat your friend, ${a} to ${b}!`, level: (a: number) => `You and your friend both got ${a}.`, lost: (a: number, b: number) => `Your friend wins this time, ${b} to ${a}.` },
  hi: { top: 'Under the Rock: आज ख़बरों के असली लोगों की जगह मैंने फ़ैसले लिए।', score: (n: number, of: number) => `${of} में से ${n} बार सही अंदाज़ा लगाया।`, ask: 'मुझसे आगे निकलकर दिखाओ:', friend: (n: number, of: number) => `आपके दोस्त के ${of} में से ${n} सही थे। आप आगे निकल पाएँगे?`, won: (a: number, b: number) => `आप दोस्त से आगे निकल गए! आपके ${a}, दोस्त के ${b}।`, level: (a: number) => `आप और आपका दोस्त बराबर रहे, दोनों के ${a}।`, lost: (a: number, b: number) => `इस बार दोस्त आगे रहा। आपके ${a}, दोस्त के ${b}।` },
} as const
export const dareWords = (lang: Lang) => SAYS[lang]

export function dareText(stories: StoryFile[], picks: number[][], date: string, page: string, lang: Lang): string {
  const w = SAYS[lang], hits = stories.map((s, i) => s.moments.map((m, k) => picks[i]?.[k] === m.real)), right = hits.flat().filter(Boolean).length
  return [w.top, ...stories.map((s, i) => `${hits[i].map((h) => (h ? '🟨' : '🟫')).join('')} ${s.about}`), w.score(right, hits.flat().length), `${w.ask} ${page}?beat=${right}&day=${date}`].join('\n')
}
/** The score in a friend's link, for the same day only. Anyone can edit a link, so it is only a friendly number. */
export function readBeat(search: string, date: string, of: number): number | null {
  const link = new URLSearchParams(search), beat = link.get('beat') ?? ''
  return link.get('day') === date && /^\d{1,2}$/.test(beat) && +beat <= of ? +beat : null
}
