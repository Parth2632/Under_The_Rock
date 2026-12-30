import { expect, test } from 'vitest'
import { LOOKS, POSES, reach, type Pose, type Who } from './people'
import { frameFor } from './world'

/* On 31 December 2026 the small pictures cut people's heads and hats off. These hold for every person in every pose, so also for stories nobody has written yet. */
const everyone = (Object.keys(LOOKS) as Who[]).flatMap((who) => (Object.keys(POSES) as Pose[]).map((pose): [Who, Pose] => [who, pose]))

test('a small picture never cuts a head, a hat or a raised hand', () => {
  for (const [who, pose] of everyone) for (const face of [1, -1] as const) {
    const r = reach(who, pose, face), [l, t, w] = frameFor([[-r.left, -r.top, r.right, 0]], true, 160)
    expect(t, `${who} ${pose}: top`).toBeLessThan(-r.top)
    expect(l, `${who} ${pose}: left`).toBeLessThan(-r.left)
    expect(l + w, `${who} ${pose}: right`).toBeGreaterThan(r.right)
  }
})

test('a person with a thing beside them both fit, and a small thing still fills the picture', () => {
  const [l, t, w, h] = frameFor([[-20, -50, 2, 0], [6, -24, 30, 0]], false, 160)
  expect([l < -20, t < -50, l + w > 30, t + h > 0]).toEqual([true, true, true, true])
  expect(frameFor([[-6, -12, 6, 0]], false, 160)[3]).toBe(32)
})
