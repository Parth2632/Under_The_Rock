import { fireEvent, render, screen } from '@testing-library/react'
import type { Sound } from '../sound/sound'
import { SoundButtons } from './SoundButton'

const fake = (mode: 'on' | 'off' = 'on', music = true, hasMusic = true) => {
  const s = { hasMusic, mode: () => mode, setMode: (m: 'on' | 'off') => { mode = m }, music: () => music, setMusic: (on: boolean) => { music = on }, play: vi.fn() }
  return s as unknown as Sound
}
const button = (name: string) => screen.getByRole('button', { name })

test('mute and music are two buttons, and say what they are', () => {
  const sound = fake(); render(<SoundButtons sound={sound} />)
  fireEvent.click(button('Music: on'))
  expect(sound.music()).toBe(false)
  expect(button('Sound: on')).toBeTruthy() // the effects stay
  fireEvent.click(button('Sound: on'))
  expect(sound.mode()).toBe('off')
  expect(button('Sound: off')).toBeTruthy()
})
test('with no music in the game there is only the sound button', () => {
  render(<SoundButtons sound={fake('on', true, false)} />)
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(button('Sound: on')).toBeTruthy()
})
test('while muted the music button shows off, and pressing it brings the sound back with music', () => {
  const sound = fake('off', true); render(<SoundButtons sound={sound} />)
  fireEvent.click(button('Music: off'))
  expect(sound.mode()).toBe('on'); expect(sound.music()).toBe(true)
  expect(button('Sound: on')).toBeTruthy(); expect(button('Music: on')).toBeTruthy()
})
