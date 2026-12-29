import type { Day, Story } from './types'

const THINGS = ['kite', 'cooler', 'scooter', 'mango', 'drum', 'ladder']
/** A made-up story that passes every check. Tests change one part of it. */
export const makeStory = (n = 0): Story => ({
  id: `story-${n + 1}`,
  age: 'This week',
  question: `How did the ${THINGS[n]} get lost?`,
  about: `A lost ${THINGS[n]}`,
  sources: [{ title: `Test source ${n + 1}`, url: `https://site${n + 1}.example/page` }],
  steps: THINGS.map((thing, i) => ({ card: `Story ${n + 1}: Asha drops a ${thing} in the river`, link: i ? 'so' : '', when: `Day ${i + 1}`, note: `Splash number ${i + 1}.`, quote: `the ${thing} fell in the river`, from: 0 })),
})
export const makeDay = (date = '2026-12-29', stories = 3): Day => ({ date, stories: Array.from({ length: stories }, (_, i) => makeStory(i)) })
