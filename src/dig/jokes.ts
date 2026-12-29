import { findsOf } from './finds'

/** A dry line under each result, by how many were right. One for each story of the day. They're about the rock, never about the news or the player. */
const DIGS: Record<number, string[]> = {
  0: ['The rock would like to know who is knocking.', 'The hammer is fine, thanks for asking.', 'Even the grass is fine.', 'The digger is calling this a site visit.', 'The rock was asleep. It still is.'],
  1: ['Deep enough to plant one tomato.', 'Two ants came to look, and left.', 'The rock thought it was the wind.', 'The rock will be fine by evening.', 'A worm did the same yesterday, without a hammer.'],
  2: ['A pothole. Someone will put a branch in it soon.', 'Deep enough to lose one slipper.', 'The digger calls it a hole. The rock calls it a dent.', 'A dog looked at it and went to dig somewhere else.', 'Deep enough for a mango seed and a lot of hope.'],
  3: ['Halfway down is also halfway up. Please don’t tell the digger.', 'The rock has stopped laughing.', 'Too deep to climb out, so we may as well continue.', 'The rock has called its elder brother.', 'Half a hole is still a hole. Ask any road.'],
  4: ['The neighbours have started complaining about the noise.', 'The rock has started saying please.', 'One more hit and the rock was going to cry.', 'The rock says it was planning to leave anyway.', 'The rock has asked to speak to the manager.'],
  6: ['There was a rock here a minute ago.', 'The rock said it was solid. It lied.', 'The rock has asked to be moved to another game.', 'The rock has left the group.', 'The hole is now smoother than the road to it.'],
}
export const digJoke = (right: number, story: number): string => DIGS[right][story % DIGS[right].length]

/** What the deepest find of the day has to say. In the order of the finds. */
const FOUND = [
  'The phone still works. It has 212 good morning messages.',
  'The TV still works. Nobody can find the remote.',
  'The radio only works if you stand there and hold the wire.',
  'Someone has already done the crossword. Wrongly.',
  'The telegram says: call me.',
  'The printing block has one letter on it. It was a very short newspaper.',
  'The news drum is the first phone ever played on loudspeaker.',
  'The pigeon says the address was wrong.',
  'The stone tablet weighs 40 kilos. Nobody forwarded it twice.',
  'The cave painting has no caption. People are still arguing about it.',
]
export const dayJoke = (depth: number, stories: number): string => FOUND[findsOf(stories).filter(([at]) => at <= depth).length - 1] ?? 'You found nothing. The rock is exactly where you left it.'
