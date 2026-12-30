import { useEffect, useRef, useState } from 'react'
import type { Account } from '../game/account'
import type { Look } from '../story/words'
import { DOOR } from './doorWords'
import { drawGoogleButton } from './googleButton'
import { IN_APP } from './inApp'

interface GateProps { account: Account; draw?: typeof drawGoogleButton; agent?: string; lang?: Look }

/** The way on, after the free first story. The game goes on by itself when `account` says someone is signed in. */
export function Gate({ account, draw = drawGoogleButton, agent = navigator.userAgent, lang = 'en' }: GateProps) {
  const t = DOOR[lang]
  const inApp = IN_APP.test(agent)
  const [turn, setTurn] = useState(0) // each try draws the button again
  const [closed, setClosed] = useState(false)
  const [says, setSays] = useState(inApp ? t.inApp : '')
  const [copied, setCopied] = useState(false)
  const google = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = google.current
    if (inApp || !box) return
    let current = true
    draw(box, account.clientId, (credential) => {
      if (!current) return
      setSays(t.signing)
      void account.signIn(credential).then((worked) => { if (current) setSays(worked ? '' : t.failed) })
    }).catch(() => { if (current) { setClosed(true); setSays(t.noGoogle) } })
    return () => { current = false; box.replaceChildren() }
  }, [account, draw, inApp, turn, t])

  const link = location.origin + location.pathname + location.search
  const copy = () => { navigator.clipboard.writeText(link).then(() => setCopied(true), () => setSays(t.byHand(link))) }
  return (
    <main className="home gate" aria-label={t.sign}>
      <h1>Under the Rock</h1>
      <p>{t.free}</p>
      {account.state().status === 'ended' && <p className="aside">{t.ended}</p>}
      <div className="door">
        {!inApp && <div className="google" ref={google} />}
        <p role="status">{says}</p>
        {closed && <button type="button" className="btn" onClick={() => { setClosed(false); setSays(''); setTurn(turn + 1) }}>{t.retry}</button>}
        {inApp && <button type="button" className="btn" onClick={copy}>{copied ? t.copied : t.copy}</button>}
        <p className="keeps">{t.stay} {t.keep} <a href="./privacy.html" target="_blank" rel="noreferrer">{t.privacy}</a></p>
      </div>
    </main>
  )
}
