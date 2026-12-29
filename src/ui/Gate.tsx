import { useEffect, useRef, useState } from 'react'
import type { Account } from '../game/account'
import { Dare } from './Dare'
import { drawGoogleButton } from './googleButton'
import { IN_APP } from './inApp'

interface GateProps { account: Account; draw?: typeof drawGoogleButton; agent?: string; /** Stories still left today. */ more: number; /** A friend's score to beat. */ dare?: number | null }

/** The way on, after the free first story. The game goes on by itself when `account` says someone is signed in. */
export function Gate({ account, draw = drawGoogleButton, agent = navigator.userAgent, more, dare = null }: GateProps) {
  const inApp = IN_APP.test(agent)
  const [turn, setTurn] = useState(0) // each try draws the button again
  const [closed, setClosed] = useState(false)
  const [says, setSays] = useState(inApp ? "Google doesn't allow sign-in inside this app. Open this page in Chrome or Safari, where the day starts again." : '')
  const [copied, setCopied] = useState(false)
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
    <main className="home gate" aria-label="Sign in to play">
      <h1>Under the Rock</h1>
      <p>That was the free story. Sign in to dig the other {more} and keep your streak.</p>
      {dare !== null && <Dare depth={dare} />}
      {account.state().status === 'ended' && <p className="aside">You were signed out on this device. That happens when you sign in on another one. Your progress is still here.</p>}
      <div className="door">
        {!inApp && <div className="google" ref={google} />}
        <p role="status">{says}</p>
        {closed && <button type="button" className="btn" onClick={() => { setClosed(false); setSays(''); setTurn(turn + 1) }}>Try again</button>}
        {inApp && <button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy the link'}</button>}
        <p className="keeps">You stay signed in here until you sign in on another device. We keep the dates you played and your points. We don't keep your name, email or photo. <a href="./privacy.html" target="_blank" rel="noreferrer">Privacy</a></p>
      </div>
    </main>
  )
}
