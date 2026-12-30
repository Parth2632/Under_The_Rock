/** Pieces in one story. The player puts them in the order they happened. */
export const PIECES = 6
/** Stories in a normal day, and the fewest a day may have. The game counts the stories in the day file, so a short day still plays. */
export const STORIES = 5
/** How many a new day gets. 30 December 2026 had five, and that was a lot for one sitting. */
export const PER_DAY = 3
export const FEWEST = 3
/** From here on the clock ticks aloud. */
export const SECONDS_LEFT_LOUD = 10

export interface Source { title: string; url: string }

/** One step of a true story. */
export interface Step {
  /** What the card says. It must be clear alone, because the cards are shuffled. */
  card: string
  /** How it follows from the step before: "so", "but", "then". Empty for the first. */
  link: string
  when: string
  /** One light line, shown after the round. */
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
  /** What a player who never heard of this must know, shown before the cards. It gives no step away. */
  premise?: string
  /** True for a fun rumour or theory that nobody has proved. The game says so before the first card. */
  unproven?: true
  /** True when people were hurt in it. The game then makes no joke after it. */
  careful?: true
  /** True for important news, told without a joke. Only such a story may follow a careful one. */
  important?: true
  /** What the story is about, so two of the same kind never stand next to each other. */
  domain?: Domain
}

export const DOMAINS = ['sport', 'films and TV', 'internet', 'animals', 'law', 'money', 'science and tech', 'travel', 'food', 'art', 'history', 'people'] as const
export type Domain = (typeof DOMAINS)[number]

/** What a player must know about a story before playing it. */
export const UNPROVEN = 'A rumour, not a proven fact.'

export interface Day { date: string; stories: Story[] }
