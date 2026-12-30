import { checkStory } from './check'
import { learn } from './roman'
import type { StoryFile } from './types'

/** What was picked for each choice: 0, 1, or -1 when the time ran out. Only this is saved; the pictures are made from it again. */
export type Picks = Record<string, number[]>

export const matched = (story: StoryFile, picks: number[] = []): number => story.moments.filter((m, i) => picks[i] === m.real).length

/** Gets the stories and checks each one. A story that fails is left out, so one bad file never stops the day. */
export async function loadStories(names: string[], get: typeof fetch = fetch): Promise<StoryFile[]> {
  const all = await Promise.all(names.map(async (n) => {
    try {
      const res = await get(`${import.meta.env.BASE_URL}stories/${n}.json`, { cache: 'no-cache' }), story: unknown = res.ok ? await res.json() : null
      const bad = await checkStory(story)
      if (bad.length) { console.warn(`${n} was left out:`, bad); return null }
      learn((story as StoryFile).hi?.spell)
      return story as StoryFile
    } catch { return null }
  }))
  return all.filter((s) => s !== null)
}
