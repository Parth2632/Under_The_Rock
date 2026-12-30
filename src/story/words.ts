import { roman } from './roman'
import type { Beat, StoryFile } from './types'

/* Every word on screen that isn't part of a story, in both languages. */
export type Lang = 'en' | 'hi'
/** What the player reads. `roman` is Hindi in English letters: the voice and the words are the Hindi ones, only the letters change. */
export type Look = Lang | 'roman'
export const LOOKS_LIKE: readonly Look[] = ['en', 'hi', 'roman']
export const langOf = (look: Look): Lang => (look === 'en' ? 'en' : 'hi')
const en = {
  true: 'True story.', yours: 'If it were up to you', real: 'What really happened', same: 'You got it! This really happened', you: 'You',
  slow: 'Too slow! The story goes on without you.', step: (n: number, of: number) => `Step ${n} of ${of}`, timer: 'Timer', music: 'Music', sound: 'Sound', on: 'on', off: 'off',
  full: 'The full story', matched: (who: string, n: number) => `You matched ${who} ${n} out of 5 times.`, sources: 'Sources', next: 'Next story', day: 'See your day',
  was: 'That was your day', sum: (n: number, of: number) => `You did what really happened ${n} out of ${of} times.`, of5: (n: number) => `${n} of 5`, again: 'Play all again', back: 'Back to your day', reread: 'Read the stories again', yourDay: 'Your day',
  yesterday: 'From yesterday', skip: 'Skip', remembered: 'You remembered!', other: 'It was the other one.', wait: 'One moment…', failed: 'Today’s stories didn’t load.', retry: 'Try again',
  aloud: 'Read to me', tap: 'Tap anywhere to hear it', dare: 'Challenge a friend', copied: 'Copied, now paste it', byHand: 'Copy this and send it', or: 'or', language: 'Language',
  voice: 'Voice', settings: 'Settings', narrator: 'Voice that reads to you', effects: 'All sound', limit: '45 seconds for each choice', how: 'How to play', begin: 'Let’s start', close: 'Done', press: (go: string) => `Press the button below and ${go[0].toLowerCase()}${go.slice(1)}.`,
}
export type Words = typeof en
const hi: Words = {
  true: 'सच्ची कहानी।', yours: 'अगर आपकी चलती', real: 'असल में यह हुआ', same: 'सही! असल में यही हुआ', you: 'आप',
  slow: 'देर हो गई! कहानी आपके बिना आगे बढ़ गई।', step: (n, of) => `${of} में से ${n}`, timer: 'टाइमर', music: 'संगीत', sound: 'आवाज़', on: 'चालू', off: 'बंद',
  full: 'पूरी कहानी', matched: (who, n) => (who === 'असली कहानी' ? `आपने 5 में से ${n} बार वही चुना जो असल में हुआ।` : `आपने 5 में से ${n} बार वही किया जो ${who} ने किया।`), sources: 'ख़बर कहाँ से', next: 'अगली कहानी', day: 'आज का नतीजा',
  was: 'आज का दिन पूरा', sum: (n, of) => `आपने ${of} में से ${n} बार वही चुना जो असल में हुआ।`, of5: (n) => `5 में से ${n}`, again: 'फिर से खेलें', back: 'वापस', reread: 'कहानियाँ फिर पढ़ें', yourDay: 'आज का नतीजा',
  yesterday: 'कल की कहानी से', skip: 'रहने दें', remembered: 'आपको याद है!', other: 'सही जवाब दूसरा था।', wait: 'एक पल…', failed: 'आज की कहानियाँ नहीं खुलीं।', retry: 'फिर कोशिश करें',
  aloud: 'पढ़कर सुनाएँ', tap: 'सुनने के लिए कहीं भी छुएँ', dare: 'दोस्त को चुनौती दें', copied: 'कॉपी हो गया, अब भेजें', byHand: 'इसे कॉपी करके भेजें', or: 'या', language: 'भाषा',
  voice: 'सुनाएँ', settings: 'सेटिंग', narrator: 'कहानी पढ़कर सुनाएँ', effects: 'सारी आवाज़ें', limit: 'हर सवाल पर 45 सेकंड', how: 'कैसे खेलें', begin: 'चलिए, शुरू करें', close: 'हो गया', press: (go) => `नीचे दिया बटन दबाएँ और ${go}।`,
}
export const WORDS: Record<Lang, Words> = { en, hi }
/** The same list with every line in English letters. */
export const romanAll = <T extends object>(words: T): T => Object.fromEntries(Object.entries(words).map(([k, v]) => [k, typeof v === 'string' ? roman(v) : typeof v === 'function' ? (...a: unknown[]) => roman(String((v as (...a: unknown[]) => unknown)(...a))) : v])) as T
/** What stands on the screen. `WORDS` is what the narrator says. */
export const SHOWN: Record<Look, Words> = { en, hi, roman: { ...romanAll(hi), on: 'On', off: 'Off' } }
/** One line of a story, in the letters the player reads. */
export const inLook = (line: string, look: Look): string => (look === 'roman' ? roman(line) : line)

/** The lines said inside scenes, changed wherever they are. */
const swap = (b: Beat, lines: Record<string, string>): Beat =>
  'together' in b ? { together: b.together.map((x) => swap(x, lines)) } : 'inTurn' in b ? { inTurn: b.inTurn.map((x) => swap(x, lines)) } : 'times' in b ? { ...b, beats: b.beats.map((x) => swap(x, lines)) } : b.do === 'say' ? { ...b, line: lines[b.line] ?? b.line } : b
/** The same story with its words in this language. */
export function inLang(s: StoryFile, lang: Lang): StoryFile {
  if (lang === 'en') return s
  const h = s.hi, all = (beats: Beat[]) => beats.map((b) => swap(b, h.lines))
  return {
    ...s, match: h.match, about: h.about, start: { ...s.start, ...h.start, scene: all(s.start.scene) },
    moments: s.moments.map((m, i) => ({ ...m, ...h.moments[i], scene: all(m.scene), wrong: m.wrong && all(m.wrong) })),
    end: s.end.map(([n], i) => [n, h.end[i]]), recall: { ...s.recall, ...h.recall }, told: s.told.map((t, i) => ({ ...t, text: h.told[i] })),
  }
}
