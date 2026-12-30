import { useEffect, useRef, useState } from 'react'
import type { StorySound } from '../story/tune'
import { hush } from '../story/voice'
import { useLang } from './lang'
import { CROSS, GEAR, MIC, SLASH, SPEAKER, WAVES } from './icons'
import { Settings } from './Settings'

/** The three buttons in the top corner of every screen: the narrator, all sound, and the settings. Each has its name under it. */
export function TopButtons({ sound }: { sound: StorySound }) {
  const { w, aloud, setAloud, sheet, setSheet } = useLang(), [on, setOn] = useState(sound.mode() === 'on')
  // Before the first tap a browser plays nothing, so a tap on the microphone then means "speak", not "stop".
  const asleep = useRef(false)
  useEffect(() => {
    if (sound.awake()) return
    asleep.current = true
    const wake = () => { asleep.current = false }
    document.addEventListener('click', wake, { once: true })
    return () => document.removeEventListener('click', wake)
  }, [sound])
  const setSound = (next: boolean) => { sound.setMode(next ? 'on' : 'off'); if (next) sound.play('done'); else hush(); setOn(next) }
  const speaks = aloud && on
  const voice = () => { if (speaks && asleep.current) return; if (!on) setSound(true); if (!speaks !== aloud) setAloud(!speaks) }
  const button = (name: string, label: string, state: boolean | null, art: string, press: () => void) => {
    const says = state === null ? name : `${name}: ${state ? w.on : w.off}`
    return <button type="button" className={`sound ${state === false ? 'off' : ''}`} aria-label={says} title={says} onClick={press} data-quiet><svg viewBox="0 0 14 14" width="28" height="28" aria-hidden="true" fill="currentColor" fillRule="evenodd"><path d={art} />{state === false && art === MIC && <path d={SLASH} />}</svg><small aria-hidden="true">{label}</small></button>
  }
  return (
    <div className="sounds">
      {button(w.narrator, w.voice, speaks, MIC, voice)}
      {button(w.effects, w.sound, on, `${SPEAKER} ${on ? WAVES : CROSS}`, () => setSound(!on))}
      {button(w.settings, w.settings, null, GEAR, () => setSheet('settings'))}
      {sheet && <Settings sound={sound} on={on} setSound={setSound} setVoice={voice} />}
    </div>
  )
}
