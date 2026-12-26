import { newGame, type Game } from './game'
import { shareText } from './share'

const yes = { points: 90, solved: true, answer: 'Petrol' }
const finished: Game = { ...newGame(), phase: 'out', results: [yes, yes, yes, yes, yes, yes, { points: 0, solved: false }] }

test('share text gives no answers away', () => {
  const t = shareText(finished, 3)
  expect(t).toBe('Under the Rock\n🟨🟨🟨🟨🟨🟨⬛\n6 of 7 cracked, 540 points\n3 days out of the rock')
  expect(t).not.toMatch(/petrol/i)
})
test('one day is singular', () => expect(shareText(finished, 1)).toMatch(/1 day out of the rock$/))
test('the time is shared, and a skipped question looks different from a missed one', () => {
  const skipped = { points: 0, solved: false, skipped: true as const }
  const t = shareText({ ...finished, seconds: 185, results: [yes, yes, yes, yes, yes, skipped, { points: 0, solved: false }] }, 3)
  expect(t).toBe('Under the Rock\n🟨🟨🟨🟨🟨⏭️⬛\n5 of 7 cracked, 450 points, 3:05\n3 days out of the rock')
})
