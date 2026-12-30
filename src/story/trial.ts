import { checkStory } from './check'
import type { StoryFile } from './types'

/* The new game on trial, on this computer only. It keeps its own save, so the live game's days and points are never touched. */
const KEY = 'utr:stories-trial'
type Box = Pick<Storage, 'getItem' | 'setItem'>
/** What was picked for each choice: 0, 1, or -1 when the time ran out. Only this is saved; the pictures are made from it again. */
export type Picks = Record<string, number[]>
const browserBox = (): Box | undefined => { try { return window.localStorage } catch { return undefined } }

export function loadPicks(box: Box | undefined = browserBox()): Picks {
  try {
    const saved: unknown = JSON.parse(box?.getItem(KEY) ?? '{}')
    if (typeof saved !== 'object' || saved === null) return {}
    return Object.fromEntries(Object.entries(saved).filter(([, p]) => Array.isArray(p) && p.length <= 5 && p.every((n) => n === 0 || n === 1 || n === -1)))
  } catch { return {} }
}
export function savePicks(picks: Picks, box: Box | undefined = browserBox()): void { try { box?.setItem(KEY, JSON.stringify(picks)) } catch { /* blocked: it lasts until the page closes */ } }

export const matched = (story: StoryFile, picks: number[] = []): number => story.moments.filter((m, i) => picks[i] === m.real).length

/** Gets the stories and checks each one. A story that fails is left out, so one bad file never stops the day. */
export async function loadStories(names: string[], get: typeof fetch = fetch): Promise<StoryFile[]> {
  const all = await Promise.all(names.map(async (n) => {
    try {
      const res = await get(`${import.meta.env.BASE_URL}stories/${n}.json`, { cache: 'no-cache' }), story: unknown = res.ok ? await res.json() : null
      const bad = await checkStory(story)
      if (bad.length) { console.warn(`${n} was left out:`, bad); return null }
      return story as StoryFile
    } catch { return null }
  }))
  return all.filter((s) => s !== null)
}
