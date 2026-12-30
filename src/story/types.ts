import type { SoundName } from '../sound/sound'
import type { Pose, Who } from './people'
import type { Fx, Mood } from './tune'

/** A true story as plain data. Nothing in it is code, so a story made by an AI can only pick from what the game already knows. */
export const SPOTS = ['off-left', 'wide-left', 'far-left', 'left', 'middle', 'right', 'far-right', 'wide-right', 'off-right'] as const
/** A named place, a named place and some dots ("left+6"), or dots from the middle. */
export type Spot = number | string
export const PLACES = ['field', 'ground', 'lake', 'space', 'street', 'home', 'office', 'court', 'school', 'sea', 'stage'] as const
export type PlaceName = (typeof PLACES)[number]
/** What a place can do. Each goes from 0 to 1, except `gone`: the feet of water that left the lake. */
export const DIALS = ['night', 'siren', 'crops', 'lamps', 'power', 'stumps', 'gone', 'pumps', 'running'] as const
export type Dial = (typeof DIALS)[number]
export type AnyPose = Pose | 'swim'

export interface PersonAt { id: string; look?: Who; pose?: AnyPose; face?: 1 | -1; x: Spot; y?: number }
/** `y` is where its lowest part is: 0 on the ground, less than 0 above it. `front` puts it before the people. */
export interface ThingAt { id: string; art: string; x: Spot; y?: number; turn?: number; on?: boolean; front?: boolean }
export interface Snap { place: PlaceName; dials?: Partial<Record<Dial, number>>; people?: PersonAt[]; things?: ThingAt[] }

export type Act =
  | { do: 'enter'; who: string; look?: Who; from: 'left' | 'right'; x: Spot; ms?: number; pose?: Pose; face?: 1 | -1 }
  | ({ do: 'appear' } & PersonAt)
  | { do: 'walk'; who: string; x: Spot; ms?: number; pose?: Pose; face?: 1 | -1 }
  | { do: 'leave'; who: string; to: 'left' | 'right'; ms?: number }
  | { do: 'pose'; who: string; pose?: Pose; face?: 1 | -1; look?: Who }
  | { do: 'hop'; who: string; high?: number; ms?: number }
  | ({ do: 'put' } & ThingAt)
  | { do: 'take'; what: string }
  | { do: 'switch'; what: string; on: boolean }
  /** Moves a person or a thing in a line, or over an arc when `high` is there. */
  | { do: 'glide'; what: string; x?: Spot; y?: number; ms: number; high?: number; turn?: number; even?: boolean }
  | { do: 'place'; to: PlaceName }
  | { do: 'set'; dial: Dial; to: number; ms?: number; even?: boolean }
  | { do: 'sound'; name: Fx | SoundName }
  | { do: 'flash'; much: number; ms: number }
  | { do: 'splash'; x: Spot; big: number }
  | { do: 'signal'; from: string; to: string; ms: number; hold: number }
  | { do: 'think'; who: string; art: string; ms: number }
  | { do: 'close'; art: string; taps: number }
  | { do: 'say'; line: string }
  | { do: 'rest'; ms: number }
export type Beat = Act | { together: Beat[] } | { inTurn: Beat[] } | { times: number; beats: Beat[] }

/** A small picture: a painted back, with people and things on it. x runs from 0 to 120. */
export interface Card { back: string; people?: { who: Who; pose: AnyPose; face: 1 | -1; x: number; y?: number }[]; things?: { art: string; x: number; y: number; on?: boolean }[] }
export interface Moment {
  say: string; ask?: string; choices: [string, string]
  /** Which choice really happened. */
  real: 0 | 1
  /** Where the other choice leads. Clearly made up, and shown before the real thing. */
  other: string
  reply: string
  /** The real answer stays hidden until the scene has shown it. */
  secret?: true
  cards: [Card, Card]; music: Mood; scene: Beat[]
  /** A short, silly scene of the choice that never happened. Afterwards everything goes back to where it was. */
  wrong?: Beat[]
}
/** Every word of a story in another language. The pictures and the scenes stay the same. */
export interface StoryWords {
  match: string; about: string; start: { say: string; go: string; from?: string }
  moments: { say: string; ask?: string; choices: [string, string]; other: string; reply: string }[]
  end: string[]; recall: { ask: string; line: string }; told: string[]
  /** Lines said inside a scene: the English one, then this one. */
  lines: Record<string, string>
  /** How names and English words in this story are typed in English letters, when the game doesn't know them yet. */
  spell?: Record<string, string>
}
/** A thing drawn for one story: simple shapes, and how tall it stands when a person is 40. */
export interface Drawing { id: string; tall: number; shapes: string[]; /** What it does while it is switched on. */ works?: 'fire' | 'waves' | 'light' }
export interface StoryFile {
  id: string
  /** Finishes "You matched" at the end: "the real officer". */
  match: string
  /** What it is about, without giving it away. */
  about: string
  drawings?: Drawing[]
  /** `then` is the song for the first scene, when it is another one. */
  /** `from` is its own page before the story: what was in the news, where and when, and who the player is in it. */
  start: { say: string; go: string; from?: string; music: Mood; then?: Mood; snap: Snap; scene: Beat[] }
  moments: Moment[]
  /** What the last page says, by how many choices matched. */
  end: [upTo: number, line: string][]
  /** One question for the next day. It shows the two pictures of choice number `of` (0 is the first) again, and `line` tells the answer. */
  recall: { ask: string; of: number; line: string }
  told: { text: string; pic: Snap; x: number; y?: number }[]
  sources: { title: string; url: string }[]
  hi: StoryWords
}
