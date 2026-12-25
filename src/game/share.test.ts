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
