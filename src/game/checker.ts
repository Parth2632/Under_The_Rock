import type { Category } from '../day/types'
import { ask, json, Refused } from './server'

export interface Verdict { counts: boolean; /** The listed answer it means, or empty. */ same: string; category: Category }
/** Asks our server about an answer that isn't on the list. Null when nobody can say, and then the list alone decides. */
export interface Checker { check(day: string, question: number, said: string): Promise<Verdict | null> }

/** The clock waits this long at most, so a slow answer is no way to buy time. */
export const MOST_WAIT = 4500
/** The server takes no longer answers. */
export const LONGEST = 40
/** After a failure the game stops asking for a while, so nobody waits for nothing. */
const REST = 60_000

export function makeChecker(get: typeof fetch = (...a) => fetch(...a), now = () => Date.now()): Checker {
  let restUntil = 0
  return {
    async check(day, question, said) {
      if (now() < restUntil || said.length > LONGEST) return null
      try {
        const v = await ask(get, '/check', { ...json('POST', { day, question, said }), limit: MOST_WAIT }) as Partial<Verdict> | null
        return typeof v?.counts === 'boolean' && typeof v.same === 'string' && (v.category === 'Uncommon' || v.category === 'Rare') ? v as Verdict : null
      } catch (e) {
        if (!(e instanceof Refused)) restUntil = now() + REST
        return null
      }
    },
  }
}
