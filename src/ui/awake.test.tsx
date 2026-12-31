import { act, fireEvent, render } from '@testing-library/react'
import { IDLE_MS, useAwake } from './awake'

function Game() { useAwake(); return <p>game</p> }
let locks: (EventTarget & { released: boolean; release: () => Promise<void> })[], request: ReturnType<typeof vi.fn>, seen: DocumentVisibilityState
beforeEach(() => {
  locks = []; seen = 'visible'; vi.useFakeTimers()
  request = vi.fn(async () => { const l = Object.assign(new EventTarget(), { released: false, release: async () => { l.released = true; l.dispatchEvent(new Event('release')) } }); locks.push(l); return l })
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => seen })
})
afterEach(() => { vi.useRealTimers(); Reflect.deleteProperty(navigator, 'wakeLock'); Reflect.deleteProperty(document, 'visibilityState') })
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(1) }), held = () => locks.filter((l) => !l.released).length

test('the screen stays on while a story is open, and may sleep again after it', async () => {
  const { unmount } = render(<Game />); await settle(); expect(held()).toBe(1)
  unmount(); await settle(); expect(held()).toBe(0)
})
test('it asks again when the player comes back, because a phone lets go when the page is hidden', async () => {
  render(<Game />); await settle()
  seen = 'hidden'; await locks[0].release(); document.dispatchEvent(new Event('visibilitychange')); await settle(); expect(held()).toBe(0)
  seen = 'visible'; document.dispatchEvent(new Event('visibilitychange')); await settle(); expect(held()).toBe(1)
})
test('a phone left alone may sleep, and a tap wakes it for the game again', async () => {
  render(<Game />); await settle()
  await act(async () => { await vi.advanceTimersByTimeAsync(IDLE_MS + 1000) }); expect(held()).toBe(0)
  fireEvent.pointerDown(document.body); await settle(); expect(held()).toBe(1)
  fireEvent.pointerDown(document.body); await settle(); expect(held()).toBe(1); expect(locks).toHaveLength(2)
})
test('a browser that refuses, or an old one, still plays', async () => {
  request.mockRejectedValue(new Error('low battery')); render(<Game />); await settle()
  Reflect.deleteProperty(navigator, 'wakeLock'); render(<Game />); await settle()
})
