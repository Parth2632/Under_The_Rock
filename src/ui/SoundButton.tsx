import { useState } from 'react'
import type { Sound } from '../sound/sound'
import { hush } from '../story/voice'
import { useLang } from './lang'

// Drawn in whole squares on a 14 by 14 grid, like everything else in the game.
const SPEAKER = 'M1 5h2v4H1zM3 4h2v6H3zM5 3h1v8H5zM6 2h1v10H6z'
const WAVES = 'M8 5h1v4H8zM10 4h1v6h-1zM12 3h1v8h-1z'
const CROSS = 'M9 5h1v1H9zM10 6h1v2h-1zM9 8h1v1H9zM11 5h1v1h-1zM11 8h1v1h-1z'
const NOTE = 'M4 2h8v2H4zM4 4h2v6H4zM10 4h2v5h-2zM2 9h2v3H2zM4 10h1v2H4zM8 8h2v3H8zM10 9h1v2h-1z'
const SLASH = 'M1 1h2v1H1zM3 2h1v1H3zM4 3h1v1H4zM5 4h1v1H5zM6 5h1v1H6zM7 6h1v1H7zM8 7h1v1H8zM9 8h1v1H9zM10 9h1v1h-1zM11 10h1v1h-1zM12 11h1v2h-1z'

/** Mute for everything, always in the same corner. The music button is there only where music plays. */
export function SoundButtons({ sound, tunes = true }: { sound: Sound; tunes?: boolean }) {
  const { t } = useLang()
  const [state, setState] = useState({ on: sound.mode() === 'on', music: sound.music() })
  const change = (on: boolean, music: boolean) => {
    if (music !== state.music) sound.setMusic(music)
    if (on !== state.on) sound.setMode(on ? 'on' : 'off')
    if (on && !state.on) sound.play('done') // so the player hears that it is back
    if (!on) hush()
    setState({ on, music })
  }
  const playing = state.on && state.music
  const button = (name: string, on: boolean, art: string, press: () => void) => (
    <button type="button" className={`sound ${on ? '' : 'off'}`} aria-label={`${name}: ${on ? t.on : t.off}`} title={`${name}: ${on ? t.on : t.off}`} onClick={press} data-quiet>
      <svg viewBox="0 0 14 14" width="28" height="28" aria-hidden="true" fill="currentColor"><path d={art} /></svg>
    </button>
  )
  return (
    <div className="sounds">
      {sound.hasMusic && tunes && button(t.music, playing, playing ? NOTE : `${NOTE} ${SLASH}`, () => (playing ? change(true, false) : change(true, true)))}
      {button(t.sound, state.on, `${SPEAKER} ${state.on ? WAVES : CROSS}`, () => change(!state.on, state.music))}
    </div>
  )
}
