import { newGame, type Game } from './rules'
import { shareText } from './share'

const g: Game = { ...newGame(), index: 2, phase: 'out', results: [{ order: [0, 1, 2, 3, 4, 5], points: 100 }, { order: [1, 0, 2, 3, 5, 4], points: 20 }, { order: [5, 4, 3, 2, 1, 0], points: 0 }] }
test('the text shows how each story went and gives nothing away', () => {
  expect(shareText(g, 3)).toBe('Under the Rock: I dug 120 m\n🟨🟨🟨🟨🟨🟨\n🟫🟫🟨🟨🟫🟫\n🟫🟫🟫🟫🟫🟫\n3 days out of the rock')
  expect(shareText(g, 1)).toMatch(/1 day out of the rock$/)
})
test('with a link, the last line dares a friend', () => expect(shareText(g, 3, 'https://game.example/?beat=120')).toMatch(/\nCan you dig deeper\? https:\/\/game\.example\/\?beat=120$/))
