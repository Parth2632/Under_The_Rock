import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Account } from '../game/account'
import { drawGoogleButton } from './googleButton'

type Step = 'rest' | 'google' | 'busy' | 'sign-out' | 'delete'
/** Browsers inside other apps, where Google refuses to sign anyone in. */
const IN_APP = /; wv\)|LinkedInApp|FBAN|FBAV|Instagram/

interface KeepStreakProps {
  account: Account
  /** True from the third day played. Before that it only offers a way in for a player with a new phone. */
  asks: boolean
  draw?: typeof drawGoogleButton
  agent?: string
}

/** Optional sign-in, so a streak survives a new phone. One quiet line, and never during a question. */
export function KeepStreak({ account, asks, draw = drawGoogleButton, agent = navigator.userAgent }: KeepStreakProps) {
  const { status, saved, apart } = useSyncExternalStore(account.subscribe, account.state)
  const [step, setStep] = useState<Step>('rest')
  const [note, setNote] = useState('')
  const [again, setAgain] = useState(false)
  const google = useRef<HTMLDivElement>(null), panel = useRef<HTMLElement>(null)

  // The pressed button is gone after each step, so the focus moves to the panel instead of getting lost.
  const go = (next: Step, says = '') => { setStep(next); setNote(says); panel.current?.focus({ preventScroll: true }) }

  useEffect(() => {
    const box = google.current
    if (step !== 'google' || !box) return
    let current = true
    draw(box, account.clientId, (credential) => {
      if (!current) return
      go('busy', 'Signing you in…')
      void account.signIn(credential).then((worked) => {
        setAgain(!worked)
        go('rest', worked ? '' : "That didn't work. Your streak is still safe on this device.")
      })
    }).catch(() => { if (current) { setAgain(true); go('rest', "Google's sign-in didn't open here. Try this page in Chrome or Safari.") } })
    return () => { current = false; box.replaceChildren() }
  }, [step, account, draw])

  const signIn = () => {
    setAgain(false)
    if (IN_APP.test(agent)) go('rest', "Google doesn't allow sign-in inside this app. Open this page in Chrome or Safari.")
    else go('google')
  }
  const finish = (doing: string, work: () => Promise<boolean>, done: string) => {
    go('busy', doing)
    void work().then((worked) => go('rest', worked ? done : account.state().status === 'ended' ? '' : "We can't reach the server, so nothing changed. Try again in a minute."))
  }

  const says = note || (step !== 'rest' ? '' : status === 'in' ? (apart ? "The streak that was here belongs to another account, so it's kept apart. This is yours." : saved ? 'Your streak is saved to your account.' : "Today isn't saved to your account yet. It will be next time you open the game online.")
    : status === 'ended' ? 'Your sign-in ran out. Your streak is still on this device.' : '')
  return (
    <section className="keep" ref={panel} tabIndex={-1} aria-label="Keep your streak">
      <p role="status">{says}</p>
      {step === 'rest' && status === 'in' && (
        <p className="choices"><button type="button" onClick={() => go('sign-out')}>Sign out</button><button type="button" onClick={() => go('delete')}>Delete my data</button></p>
      )}
      {step === 'rest' && status !== 'in' && (
        <p className="choices">
          {!says && <span>{asks ? 'Changing phones or clearing your browser would lose your streak.' : 'Played on another phone?'}</span>}
          <button type="button" onClick={signIn}>{again ? 'Try again' : status === 'ended' ? 'Sign in again' : asks ? 'Sign in to keep it' : 'Sign in'}</button>
        </p>
      )}
      {step === 'google' && (
        <>
          <p>We keep the dates you played and your points. We don't keep your name, email or photo. <a href="./privacy.html" target="_blank" rel="noreferrer">Privacy</a></p>
          <div className="google" ref={google} />
          <p className="choices"><button type="button" onClick={() => go('rest')}>Not now</button></p>
        </>
      )}
      {step === 'sign-out' && (
        <>
          <p>Your streak will leave this device and stay in your account.</p>
          <p className="choices"><button type="button" onClick={() => finish('Signing you out…', account.signOut, 'Signed out. Sign in again to bring your streak back.')}>Yes, sign out</button><button type="button" onClick={() => go('rest')}>Stay signed in</button></p>
        </>
      )}
      {step === 'delete' && (
        <>
          <p>This deletes your days and points from our server and signs you out everywhere. It can't be undone. The streak on this device stays.</p>
          <p className="choices"><button type="button" onClick={() => finish('Deleting…', account.erase, 'Deleted from our server. The streak on this device is still here.')}>Yes, delete it</button><button type="button" onClick={() => go('rest')}>Keep it</button></p>
        </>
      )}
    </section>
  )
}
