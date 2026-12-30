/* A true story with its proof. The picture stories are drawn from these. The first ones were made for an older game, where players put the six events in order. */
/** Events in one story, in the order they happened. */
export const PIECES = 6
export interface Source { title: string; url: string }

/** One step of a true story. */
export interface Step {
  /** What the card says. It must be clear alone. */
  card: string
  /** How it follows from the step before: "so", "but", "then". Empty for the first. */
  link: string
  when: string
  /** One light line about it. */
  note: string
  /** The words on the source page that prove it. Stories made by the daily run always have it. */
  quote?: string
  /** Which source holds the quote. The first when it's missing. */
  from?: number
}

export interface Story {
  id: string
  /** How old the news is, such as "This week". */
  age: string
  question: string
  about: string
  sources: Source[]
  /** In the order it happened. */
  steps: Step[]
  /** 2 or more when a big story comes back because something new happened in it. */
  chapter?: number
  /** What a player who never heard of this must know. */
  premise?: string
  /** True for a fun rumour or theory that nobody has proved. */
  unproven?: true
  /** True when people were hurt in it. */
  careful?: true
  /** True for laws, courts and public issues, told without a joke. The picture stories leave these out. */
  important?: true
  /** What the story is mostly about. */
  domain?: Domain
}

export const DOMAINS = ['sport', 'films and TV', 'internet', 'animals', 'law', 'money', 'science and tech', 'travel', 'food', 'art', 'history', 'people'] as const
export type Domain = (typeof DOMAINS)[number]

/** One file: the stories proved on that day. */
export interface Day { date: string; stories: Story[]; /** True when the daily run found it, so it was never in the older game. */ found?: true }
