import { useLayoutEffect, type RefObject } from 'react'

const STAGE_WIDTH = 390
/** The drawing is 844 tall, but its last 44 are plain rock that the answer bar can cover. */
const STAGE_HEIGHT = 800
const HEADER = 60
const BAR = 128

/**
 * Fits the drawing to the screen and keeps the answer bar above the phone keyboard.
 * The numbers go into CSS variables on the frame, so React doesn't redraw while they change.
 */
export function useStage(frame: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const view = window.visualViewport
    let full = window.innerHeight
    let width = window.innerWidth

    const fit = () => {
      const el = frame.current
      if (!el) return
      const typing = document.activeElement instanceof HTMLInputElement
      // Some browsers shrink the page for the keyboard. Keep the size from before it opened.
      // On a phone, a big sudden drop is the keyboard, even if the box has just lost focus.
      const phone = window.matchMedia?.('(pointer: coarse)').matches ?? false
      const keyboardUp = typing || (phone && window.innerHeight < full * 0.8)
      if (!keyboardUp || window.innerWidth !== width) full = window.innerHeight
      width = window.innerWidth

      const visible = Math.min(view?.height ?? full, window.innerHeight)
      const keyboard = typing && visible < full * 0.8
      // Only trust the viewport's offset while the keyboard is open: iOS can leave it wrong afterwards.
      const height = keyboard ? visible : window.innerHeight
      // The question comes first when typing starts, even if the sign was scrolled to a hint.
      const sign = el.querySelector('.sign')
      if (sign && keyboard && el.dataset.typing !== 'true') sign.scrollTop = 0
      el.dataset.typing = String(keyboard)
      const scale = Math.min(width / STAGE_WIDTH, full / STAGE_HEIGHT)
      el.style.setProperty('--scale', scale.toFixed(4))
      el.style.setProperty('--width', `${Math.round(STAGE_WIDTH * scale)}px`)
      el.style.setProperty('--height', `${Math.round(height)}px`)
      el.style.setProperty('--top', `${keyboard ? Math.round(view?.offsetTop ?? 0) : 0}px`)
      el.style.setProperty('--sign-max', `${Math.round((height - BAR) / scale - HEADER - 12)}px`)
      if (!keyboard) window.scrollTo(0, 0)
    }
    // Leaving the box fires before the browser moves on, so look again just after.
    const later = () => setTimeout(fit, 60)

    fit()
    window.addEventListener('resize', fit)
    view?.addEventListener('resize', fit)
    view?.addEventListener('scroll', fit)
    document.addEventListener('focusin', later)
    document.addEventListener('focusout', later)
    return () => {
      window.removeEventListener('resize', fit)
      view?.removeEventListener('resize', fit)
      view?.removeEventListener('scroll', fit)
      document.removeEventListener('focusin', later)
      document.removeEventListener('focusout', later)
    }
  }, [frame])
}
