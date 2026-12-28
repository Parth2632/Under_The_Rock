import { useEffect, useRef, useState } from 'react'
import type { Account } from '../game/account'
import { caveWall } from '../cave/rockFace'
import scene from '../cave/scene.svg.txt?raw'
import { Dare } from './Dare'
import { drawGoogleButton } from './googleButton'
import { IN_APP } from './inApp'
import { DayRock } from './Rock'
import { TOPIC_LOOKS } from './topics'

// A rock that is almost open: the game in one picture.
const PIECES = Object.values(TOPIC_LOOKS).map(({ light }, i) => (i === 1 || i === 4 || i === 5 ? null : light))

interface GateProps { account: Account; draw?: typeof drawGoogleButton; agent?: string; /** A friend's score to beat. */ dare?: number | null }

/** The way in. The game opens by itself when `account` says someone is signed in. */
export function Gate({ account, draw = drawGoogleButton, agent = navigator.userAgent, dare = null }: GateProps) {
  const inApp = IN_APP.test(agent)
  const [turn, setTurn] = useState(0) // each try draws the button again
  const [closed, setClosed] = useState(false)
  const [says, setSays] = useState(inApp ? "Google doesn't allow sign-in inside this app. Open this page in Chrome or Safari to play." : '')
  const [copied, setCopied] = useState(false)
  const [wall] = useState(() => caveWall(scene)) // our own drawing, never user text
  const google = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = google.current
    if (inApp || !box) return
    let current = true
    draw(box, account.clientId, (credential) => {
      if (!current) return
      setSays('Signing you in…')
      void account.signIn(credential).then((worked) => { if (current) setSays(worked ? '' : "That didn't work. Try again.") })
    }).catch(() => { if (current) { setClosed(true); setSays("Google's sign-in didn't open. Check your connection, or try this page in Chrome or Safari.") } })
    return () => { current = false; box.replaceChildren() }
  }, [account, draw, inApp, turn])

  const link = location.origin + location.pathname + (dare === null ? '' : location.search)
  const copy = () => { navigator.clipboard.writeText(link).then(() => setCopied(true), () => setSays(`Open this in Chrome or Safari: ${link}`)) }
  return (
    <main className="full-page doorway">
      <div className="wall" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wall }} />
      <div className="hanging">
      <section className="gate" aria-label="Sign in to play">
        <DayRock pieces={PIECES} />
        <h1>Under the Rock</h1>
        <p>Seven questions about India's news. About five minutes a day.</p>
        {dare !== null && <Dare score={dare} />}
        {account.state().status === 'ended' && <p className="ended">You were signed out on this device. That happens when you sign in on another one. Your progress is still here.</p>}
        {!inApp && <div className="google" ref={google} />}
        <p role="status">{says}</p>
        {closed && <button type="button" onClick={() => { setClosed(false); setSays(''); setTurn(turn + 1) }}>Try again</button>}
        {inApp && <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy the link'}</button>}
        <p className="keeps">You stay signed in here until you sign in on another device. We keep the dates you played and your points. We don't keep your name, email or photo. An AI may check answers we don't know. <a href="./privacy.html" target="_blank" rel="noreferrer">Privacy</a></p>
      </section>
      </div>
    </main>
  )
}
