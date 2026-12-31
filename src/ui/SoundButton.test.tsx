import { fireEvent, render, screen } from '@testing-library/react'
import type { StorySound } from '../story/tune'
import { LangProvider } from './lang'
import { TopButtons } from './SoundButton'

vi.mock('../story/world', () => ({ still: () => '' })) // this test has no canvas to draw on
const fake = (mode: 'on' | 'off' = 'on', awake = true) => {
  let music = true; const nothing = () => {}
  return { mode: () => mode, setMode: (m: 'on' | 'off') => { mode = m }, music: () => music, setMusic: (on: boolean) => { music = on }, play: vi.fn(), awake: () => awake, ready: nothing, talk: nothing } as unknown as StorySound
}
const show = (sound: StorySound) => render(<LangProvider sound={sound}><TopButtons sound={sound} /></LangProvider>)
const button = (name: string | RegExp) => screen.getByRole('button', { name }), row = (name: string | RegExp) => screen.getByRole('switch', { name })
beforeEach(() => localStorage.clear())

test('a new player starts in English, and the language they pick is still there after closing the game', () => {
  const first = show(fake()); expect(button('Settings')).toBeTruthy()
  fireEvent.click(button('Settings')); fireEvent.click(button('Hinglish')); first.unmount()
  show(fake()); expect(document.documentElement.lang).toBe('hi-Latn'); expect(screen.queryByRole('button', { name: 'Voice' })).toBeNull()
})
test('three buttons with their names under them', () => {
  show(fake())
  expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Voice', 'Sound', 'Settings'])
})
test('the microphone stops and starts the narrator, and the choice is kept', () => {
  show(fake())
  fireEvent.click(button(/reads to you: on/)); expect(localStorage.getItem('utr:aloud')).toBe('off')
  fireEvent.click(button(/reads to you: off/)); expect(localStorage.getItem('utr:aloud')).toBe('on')
})
test('before the first tap nothing can be heard, so a tap on the microphone doesn’t turn it off', () => {
  show(fake('on', false))
  fireEvent.click(button(/reads to you/)); expect(button(/reads to you: on/)).toBeTruthy()
  fireEvent.click(button(/reads to you/)); expect(button(/reads to you: off/)).toBeTruthy()
})
test('the microphone also brings back sound that was muted', () => {
  const sound = fake('off'); show(sound)
  fireEvent.click(button(/reads to you: off/))
  expect(sound.mode()).toBe('on'); expect(button(/reads to you: on/)).toBeTruthy()
})
test('settings hold the language, music, all sound and the clock', () => {
  const sound = fake(); show(sound); fireEvent.click(button('Settings'))
  fireEvent.click(row(/Music/)); expect(sound.music()).toBe(false); expect(sound.mode()).toBe('on')
  fireEvent.click(row(/All sound/)); expect(sound.mode()).toBe('off')
  fireEvent.click(row(/Music/)); expect(sound.mode()).toBe('on'); expect(sound.music()).toBe(true) // music asks for sound
  fireEvent.click(row(/45 seconds/)); expect(localStorage.getItem('utr:story-clock')).toBe('off')
  fireEvent.click(button('Hinglish')); expect(screen.getByText('Ho gaya')).toBeTruthy(); expect(document.documentElement.lang).toBe('hi-Latn')
  fireEvent.click(button('Kaise khelein')); expect(screen.getByText(/Namaste/)).toBeTruthy()
  fireEvent.click(button('Ho gaya')); expect(screen.queryByRole('dialog')).toBeNull()
})
