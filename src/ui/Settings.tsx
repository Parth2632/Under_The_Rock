import { useEffect, useRef, useState } from 'react'
import type { StorySound } from '../story/tune'
import { How } from './How'
import { LangButtons, useLang } from './lang'

interface Props { sound: StorySound; /** All sound is on. */ on: boolean; setSound: (on: boolean) => void; setVoice: () => void }
/** Everything a player can change, on one page over the game. How to play opens in the same place. */
export function Settings({ sound, on, setSound, setVoice }: Props) {
  const { w, aloud, timed, setTimed, sheet, setSheet } = useLang(), [music, setMusic] = useState(sound.music())
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = box.current!; if (d.showModal) d.showModal(); else d.setAttribute('open', '') }, [])
  const tune = () => { const next = !(on && music); sound.setMusic(next); setMusic(next); if (next && !on) setSound(true) }
  const row = (name: string, state: boolean, press: () => void) => <li><button type="button" role="switch" aria-checked={state} onClick={press}><span>{name}</span><b>{state ? w.on : w.off}</b></button></li>
  return (
    <dialog ref={box} className="sheet" aria-label={sheet === 'how' ? w.how : w.settings} onClose={() => setSheet(null)} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { if (e.target === box.current) setSheet(null) }}>
      {sheet === 'how' ? <How button={w.close} onDone={() => setSheet(null)} /> : (
        <div className="set">
          <h2>{w.settings}</h2>
          <LangButtons />
          <ul>
            {row(w.narrator, aloud && on, setVoice)}
            {row(w.music, music && on, tune)}
            {row(w.effects, on, () => setSound(!on))}
            {row(w.limit, timed, () => setTimed(!timed))}
          </ul>
          <button type="button" className="btn plain" onClick={() => setSheet('how')}>{w.how}</button>
          <button type="button" className="btn" onClick={() => setSheet(null)}>{w.close}</button>
        </div>
      )}
    </dialog>
  )
}
