export const TOPICS = [
  'Fun',
  'India',
  'Money and you',
  'World',
  'Politics and civics',
  'Science and tech',
  'This day in history',
] as const
export type Topic = (typeof TOPICS)[number]

export const PROOF_LABELS = ['Official record', 'The government says', 'Reported by 2 or more'] as const
export type ProofLabel = (typeof PROOF_LABELS)[number]

export const HIT_STYLES = ['smash', 'pinball', 'meteor', 'drill'] as const
export type HitStyle = (typeof HIT_STYLES)[number]

/** Chalk drawings for the cave wall: everyday objects only, no people, maps, flags or symbols. Never pick one that gives the answer away. */
export const PICTURES = [
  'letter', 'monument', 'coin', 'wave', 'parliament', 'rocket', 'flask', 'gavel', 'safe', 'speech', 'ballot', 'planets', 'calendar',
] as const
export type PictureName = (typeof PICTURES)[number]

export interface Source {
  title: string
  url: string
  /** The exact line on the page that supports the fact. */
  quote: string
}

/** How many people would think of an answer. Our estimate, from AI testers, until enough people have played. */
export const CATEGORIES = ['Common', 'Uncommon', 'Rare'] as const
export type Category = (typeof CATEGORIES)[number]

export interface Accepted {
  name: string
  match: string[]
  /** Missing on days made before categories. Then every right answer earns the same. */
  category?: Category
  why: string
  proof: ProofLabel
  sources: Source[]
}

export interface KnownWrong {
  match: string[]
  why: string
  sources: Source[]
}

export interface StoryLine {
  text: string
  source: Source
}

export interface Question {
  id: string
  topic: Topic
  style: HitStyle
  picture: PictureName
  text: string
  /** One line worth telling a friend, and where it comes from. */
  fact: string
  factSource: Source
  /** The full story, shown after the answer. Plain facts only: every line has its own proof. */
  story: StoryLine[]
  accepted: Accepted[]
  wrong: KnownWrong[]
  /** Phrases that hold a right word but mean something else, like "vice president". They never score. */
  block?: string[]
}

export interface Report {
  name: string
  url: string
  leftOut: string
}

export interface BiasGap {
  story: string
  reports: [Report, Report]
}

export interface Day {
  date: string
  questions: Question[]
  biasGap?: BiasGap
}
