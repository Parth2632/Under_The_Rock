import { newGame, type Game, type Result } from './game'
import { shareText } from './share'

const yes: Result = { points: 100, solved: true, answer: 'Petrol' }, no: Result = { points: 0, solved: false }
const finished: Game = { ...newGame(), phase: 'out', results: [yes, yes, yes, yes, yes, yes, no] }

test('share text gives no answers away', () => {
  const t = shareText(finished, 3)
  expect(t).toBe('Under the Rock\n🟨🟨🟨🟨🟨🟨⬛\n6 of 7 cracked, 600 points\n3 days out of the rock')
  expect(t).not.toMatch(/petrol/i)
})
test('with a link, the last line dares a friend', () => {
  expect(shareText(finished, 3, 'https://game.example/?beat=600')).toMatch(/3 days out of the rock\nCan you beat me\? https:\/\/game\.example\/\?beat=600$/)
})
test('one day is singular', () => expect(shareText(finished, 1)).toMatch(/1 day out of the rock$/))
test('categories, skips and lost time each look different, and the categories are named', () => {
  const as = (category: Result['category'], points: number): Result => ({ ...yes, category, points })
  const results = [as('Common', 40), as('Uncommon', 70), as('Rare', 100), as('Common', 40), { ...no, skipped: true as const }, { ...no, late: true as const }, no]
  expect(shareText({ ...finished, results }, 3)).toBe('Under the Rock\n🟨🟧🟪🟨⏭️⌛⬛\n4 of 7 cracked, 250 points\n1 Rare, 1 Uncommon, 2 Common\n3 days out of the rock')
})
