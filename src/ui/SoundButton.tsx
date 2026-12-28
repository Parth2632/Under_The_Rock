import { useState } from 'react'
import type { Sound } from '../sound/sound'

const SPEAKER = 'M4 9.500 V14.500 H8 L13 18.500 V5.500 L8 9.500 Z'
const WAVES = 'M16.500 9 C18 10.800 18 13.200 16.500 15 M19 6.500 C22 9.700 22 14.300 19 17.500'
const CROSS = 'M17 9.500 L22 14.500 M22 9.500 L17 14.500'
const NOTE = 'M9 17.500 V6 L19 4 V15.500 M9 17.500 A2.500 2.200 0 1 1 4 17.500 A2.500 2.200 0 1 1 9 17.500 M19 15.500 A2.500 2.200 0 1 1 14 15.500 A2.500 2.200 0 1 1 19 15.500'
const SLASH = 'M4 3.500 L21 20.500'

/** Music, and mute for everything. Always in the same corner, also during the launch. */
export function SoundButtons({ sound }: { sound: Sound }) {
  const [state, setState] = useState({ on: sound.mode() === 'on', music: sound.music() })
  const change = (on: boolean, music: boolean) => {
    if (music !== state.music) sound.setMusic(music)
    if (on !== state.on) sound.setMode(on ? 'on' : 'off')
    if (on && !state.on) sound.play('count') // so the player hears that it is back
    setState({ on, music })
  }
  const playing = state.on && state.music
  const button = (name: string, on: boolean, art: string, press: () => void) => (
    <button type="button" className={`sound ${on ? '' : 'off'}`} aria-label={`${name}: ${on ? 'on' : 'off'}`} title={`${name}: ${on ? 'on' : 'off'}`} onClick={press}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={art} /></svg>
    </button>
  )
  return (
    <div className="sounds">
      {button('Music', playing, playing ? NOTE : `${NOTE} ${SLASH}`, () => (playing ? change(true, false) : change(true, true)))}
      {button('Sound', state.on, `${SPEAKER} ${state.on ? WAVES : CROSS}`, () => change(!state.on, state.music))}
    </div>
  )
}
