import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Account } from '../game/account'
import type { Look } from '../story/words'
import { DOOR } from './doorWords'
import { drawGoogleButton } from './googleButton'
import { IN_APP } from './inApp'

type Step = 'rest' | 'google' | 'busy' | 'sign-out' | 'delete'

interface KeepStreakProps {
  account: Account
  /** True from the third day played. Before that it only offers a way in for a player with a new phone. */
  asks: boolean
  draw?: typeof drawGoogleButton
  agent?: string
  lang?: Look
}

/** The account on the end page: is the streak saved, sign out, delete. It can also sign in again without leaving the page. */
export function KeepStreak({ account, asks, draw = drawGoogleButton, agent = navigator.userAgent, lang = 'en' }: KeepStreakProps) {
  const t = DOOR[lang]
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
      go('busy', t.signing)
      void account.signIn(credential).then((worked) => {
        setAgain(!worked)
        go('rest', worked ? '' : t.failedSafe)
      })
    }).catch(() => { if (current) { setAgain(true); go('rest', t.noGoogleShort) } })
    return () => { current = false; box.replaceChildren() }
  }, [step, account, draw, t])

  const signIn = () => {
    setAgain(false)
    if (IN_APP.test(agent)) go('rest', t.inAppShort)
    else go('google')
  }
  const finish = (doing: string, work: () => Promise<boolean>, done: string) => {
    go('busy', doing)
    void work().then((worked) => go('rest', worked ? done : account.state().status === 'ended' ? '' : t.noServer))
  }

  const says = note || (step !== 'rest' ? '' : status === 'in' ? (apart ? t.apart : saved ? t.saved : t.unsaved)
    : status === 'ended' ? t.endedShort : '')
  return (
    <section className="keep" ref={panel} tabIndex={-1} aria-label={t.keepStreak}>
      <p role="status">{says}</p>
      {step === 'rest' && status === 'in' && (
        <p className="choices"><button type="button" onClick={() => go('sign-out')}>{t.out}</button><button type="button" onClick={() => go('delete')}>{t.del}</button></p>
      )}
      {step === 'rest' && status !== 'in' && (
        <p className="choices">
          {!says && <span>{asks ? t.lose : t.other}</span>}
          <button type="button" onClick={signIn}>{again ? t.retry : status === 'ended' ? t.again : asks ? t.toKeep : t.in}</button>
        </p>
      )}
      {step === 'google' && (
        <>
          <p>{t.keep} <a href="./privacy.html" target="_blank" rel="noreferrer">{t.privacy}</a></p>
          <div className="google" ref={google} />
          <p className="choices"><button type="button" onClick={() => go('rest')}>{t.notNow}</button></p>
        </>
      )}
      {step === 'sign-out' && (
        <>
          <p>{t.outAsk}</p>
          <p className="choices"><button type="button" onClick={() => finish(t.outBusy, account.signOut, t.outDone)}>{t.outYes}</button><button type="button" onClick={() => go('rest')}>{t.outNo}</button></p>
        </>
      )}
      {step === 'delete' && (
        <>
          <p>{t.delAsk}</p>
          <p className="choices"><button type="button" onClick={() => finish(t.delBusy, account.erase, t.delDone)}>{t.delYes}</button><button type="button" onClick={() => go('rest')}>{t.delNo}</button></p>
        </>
      )}
    </section>
  )
}
