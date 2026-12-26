import { useState } from 'react'
import type { Sound, SoundMode } from '../sound/sound'

const ART: Record<SoundMode, string> = {
  on: 'M4 9.500 V14.500 H8 L13 18.500 V5.500 L8 9.500 Z M16.500 9 C18 10.800 18 13.200 16.500 15 M19 6.500 C22 9.700 22 14.300 19 17.500',
  off: 'M4 9.500 V14.500 H8 L13 18.500 V5.500 L8 9.500 Z M17 9.500 L22 14.500 M22 9.500 L17 14.500',
}

/** Sound on or off. Always in the same corner, also during the launch. */
export function SoundButton({ sound }: { sound: Sound }) {
  const [mode, setMode] = useState(sound.mode())
  const next = () => {
    const to = mode === 'on' ? 'off' : 'on'
    sound.setMode(to)
    if (to === 'on') sound.play('count') // so the player hears that it is back
    setMode(to)
  }
  return (
    <button type="button" className="sound" aria-label={`Sound: ${mode}`} title={`Sound: ${mode}`} onClick={next}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ART[mode]} /></svg>
    </button>
  )
}
