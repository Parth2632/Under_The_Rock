import { goHome } from './home'

const HOME = 'https://game.example/'
const page = () => ({ search: '?beat=5', replace: vi.fn() })

test('the copy sends players to the address with accounts, and keeps a friend’s challenge', async () => {
  const here = page()
  expect(await goHome(HOME, here, async () => true)).toBe(true)
  expect(here.replace).toHaveBeenCalledWith('https://game.example/?beat=5')
})
test('the copy opens the game itself when that address is down', async () => {
  const here = page()
  expect(await goHome(HOME, here, async () => false)).toBe(false)
  expect(here.replace).not.toHaveBeenCalled()
})
test('the real address never sends anybody away', async () => {
  const here = page(), ask = vi.fn()
  expect(await goHome(undefined, here, ask)).toBe(false)
  expect(ask).not.toHaveBeenCalled()
})
