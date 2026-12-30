import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Account, AccountState } from '../game/account'
import { Gate } from './Gate'

const make = (status: AccountState['status'] = 'out') => {
  const state: AccountState = { status, saved: false }
  return { clientId: 'id', state: () => state, subscribe: () => () => {}, signIn: vi.fn(async () => true), sync: vi.fn(async () => true), signOut: vi.fn(async () => true), erase: vi.fn(async () => true) } satisfies Account
}
let google: (credential: string) => void
const draw = vi.fn(async (box: HTMLElement, _id: string, done: (credential: string) => void) => { google = done; box.append('Google button') })
const user = userEvent.setup()
beforeEach(() => { draw.mockClear() })
const show = (account: Account, agent?: string) => act(async () => { render(<Gate account={account} draw={draw} agent={agent} />) })

test("Google's button is there at once, with what we keep beside it", async () => {
  await show(make())
  expect(screen.getByText('Google button')).toBeVisible()
  expect(screen.getByText(/That was the free story/)).toBeVisible()
  expect(screen.getByText(/We don't keep your name, email or photo/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', './privacy.html')
})
test('passes on the signed note, and says when it did not work', async () => {
  const account = make(); account.signIn.mockResolvedValueOnce(false); await show(account)
  await act(async () => google('note'))
  expect(account.signIn).toHaveBeenCalledWith('note')
  expect(screen.getByRole('status')).toHaveTextContent("That didn't work. Try again.")
  expect(screen.getByText('Google button')).toBeVisible() // ready for another go
})
test('when Google cannot load, it says so and can be tried again', async () => {
  draw.mockRejectedValueOnce(new Error('blocked')); await show(make())
  expect(screen.getByRole('status')).toHaveTextContent("Google's sign-in didn't open.")
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(draw).toHaveBeenCalledTimes(2); expect(screen.getByText('Google button')).toBeVisible()
})
test('inside LinkedIn it asks for a real browser and hands over the link', async () => {
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  await show(make(), 'Mozilla/5.0 (iPhone) [LinkedInApp]/9.30')
  expect(draw).not.toHaveBeenCalled()
  expect(screen.getByRole('status')).toHaveTextContent('Open this page in Chrome or Safari')
  await user.click(screen.getByRole('button', { name: 'Copy the link' }))
  expect(copy).toHaveBeenCalledWith(location.origin + location.pathname)
  expect(screen.getByRole('button', { name: 'Copied' })).toBeVisible()
})
test('a device that was signed out says why', async () => {
  await show(make('ended'))
  expect(screen.getByText(/You were signed out on this device/)).toBeVisible()
})
test('a friend\'s challenge is still in the link after the move to a real browser', async () => {
  history.replaceState(null, '', '/?beat=7&day=2026-12-31')
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  await show(make(), 'Mozilla/5.0 (iPhone) [LinkedInApp]/9.30')
  await user.click(screen.getByRole('button', { name: 'Copy the link' }))
  expect(copy).toHaveBeenCalledWith(`${location.origin}/?beat=7&day=2026-12-31`)
  history.replaceState(null, '', '/')
})
