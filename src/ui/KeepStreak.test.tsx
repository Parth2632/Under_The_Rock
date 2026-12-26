import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Account, AccountState } from '../game/account'
import { KeepStreak } from './KeepStreak'

function fake(status: AccountState['status'] = 'out', saved = true) {
  let state: AccountState = { status, saved }
  const heard = new Set<() => void>()
  const set = (next: AccountState) => { state = next; heard.forEach((h) => h()) }
  const account = {
    clientId: 'id', state: () => state, subscribe: (h: () => void) => { heard.add(h); return () => heard.delete(h) },
    signIn: vi.fn(async () => { set({ status: 'in', saved: true }); return true }),
    sync: vi.fn(async () => true),
    signOut: vi.fn(async () => { set({ status: 'out', saved: false }); return true }),
    erase: vi.fn(async () => { set({ status: 'out', saved: false }); return true }),
  } satisfies Account
  return { account, set }
}
let google: (credential: string) => void
const draw = vi.fn(async (box: HTMLElement, _id: string, done: (credential: string) => void) => { google = done; box.append('Google button') })
const user = userEvent.setup()
const show = (account: Account, props: { asks?: boolean; agent?: string } = {}) => render(<KeepStreak account={account} asks draw={draw} {...props} />)
const press = (name: string) => user.click(screen.getByRole('button', { name }))
beforeEach(() => { draw.mockClear() })

test('Google is not contacted until the player asks to sign in', async () => {
  const { account } = fake(); show(account)
  expect(draw).not.toHaveBeenCalled()
  await press('Sign in to keep it')
  expect(draw).toHaveBeenCalledWith(expect.any(HTMLElement), 'id', expect.any(Function))
  expect(screen.getByText(/We keep the dates you played and your points/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', './privacy.html')
})
test('before day three it does not ask, but a player with a new phone can still sign in', () => {
  const { account } = fake(); show(account, { asks: false })
  expect(screen.queryByText(/Changing phones/)).toBeNull()
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
  expect(screen.getByText(/Played on another phone\?/)).toBeVisible()
})
test('signing in says what happened, for eyes and for screen readers', async () => {
  const { account } = fake(); show(account); await press('Sign in to keep it')
  await act(async () => google('note'))
  expect(account.signIn).toHaveBeenCalledWith('note')
  expect(screen.getByRole('status')).toHaveTextContent('Your streak is saved to your account.')
})
test('a failed sign-in is plain, loses nothing, and can be tried again', async () => {
  const { account } = fake(); account.signIn.mockResolvedValueOnce(false); show(account); await press('Sign in to keep it')
  await act(async () => google('note'))
  expect(screen.getByRole('status')).toHaveTextContent("That didn't work. Your streak is still safe on this device.")
  await press('Try again'); expect(draw).toHaveBeenCalledTimes(2)
})
test('when Google cannot load, it says so', async () => {
  draw.mockRejectedValueOnce(new Error('blocked'))
  const { account } = fake(); show(account); await press('Sign in to keep it')
  expect(screen.getByRole('status')).toHaveTextContent("Google's sign-in didn't open here. Try this page in Chrome or Safari.")
})
test.each(['Mozilla/5.0 (Linux; Android 14; wv) Chrome/140', 'Mozilla/5.0 (iPhone) [LinkedInApp]/9.30', 'Mozilla/5.0 (iPhone) Instagram 300.0'])('inside another app, it says to use a real browser: %s', async (agent) => {
  const { account } = fake(); show(account, { agent }); await press('Sign in to keep it')
  expect(draw).not.toHaveBeenCalled()
  expect(screen.getByRole('status')).toHaveTextContent("Google doesn't allow sign-in inside this app. Open this page in Chrome or Safari.")
})
test('sign out explains itself first, and can be cancelled', async () => {
  const { account } = fake('in'); show(account); await press('Sign out')
  expect(account.signOut).not.toHaveBeenCalled()
  expect(screen.getByText('Your streak will leave this device and stay in your account.')).toBeVisible()
  await press('Stay signed in'); expect(account.signOut).not.toHaveBeenCalled()
  await press('Sign out'); await press('Yes, sign out')
  expect(account.signOut).toHaveBeenCalledOnce()
  expect(screen.getByRole('status')).toHaveTextContent('Signed out. Sign in again to bring your streak back.')
})
test('delete needs a second yes, and says what stays', async () => {
  const { account } = fake('in'); show(account); await press('Delete my data')
  expect(screen.getByRole('status')).toBeEmptyDOMElement() // only the question shows
  expect(screen.getByText(/can't be undone/)).toBeVisible(); expect(account.erase).not.toHaveBeenCalled()
  await press('Yes, delete it')
  expect(screen.getByRole('status')).toHaveTextContent('Deleted from our server. The streak on this device is still here.')
})
test('a sign out or delete that failed never says it worked', async () => {
  const { account } = fake('in'); account.erase.mockResolvedValueOnce(false); show(account)
  await press('Delete my data'); await press('Yes, delete it')
  expect(screen.getByRole('status')).toHaveTextContent("We can't reach the server, so nothing changed. Try again in a minute.")
})
test('when the days here were someone else\'s, it says why the streak changed', () => {
  const { account, set } = fake('in'); show(account)
  act(() => set({ status: 'in', saved: true, apart: true }))
  expect(screen.getByRole('status')).toHaveTextContent("The streak that was here belongs to another account, so it's kept apart. This is yours.")
})
test('a day that is not sent yet is not called saved', () => {
  const { account } = fake('in', false); show(account)
  expect(screen.getByRole('status')).toHaveTextContent("Today isn't saved to your account yet. It will be next time you open the game online.")
})
test('a login that ran out asks again, even before day three', () => {
  const { account } = fake('ended'); show(account, { asks: false })
  expect(screen.getByRole('status')).toHaveTextContent('Your sign-in ran out. Your streak is still on this device.')
  expect(screen.getByRole('button', { name: 'Sign in again' })).toBeVisible()
})
