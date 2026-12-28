import { useLayoutEffect, type RefObject } from 'react'
import { layoutFor } from './layout'

/** Phones on their side are shorter than this, and small tablets are taller. */
const ROOMY_HEIGHT = 500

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
      // The question comes first when typing starts, even if the sign was scrolled.
      const sign = el.querySelector('.sign')
      if (sign && keyboard && el.dataset.typing !== 'true') sign.scrollTop = 0
      el.dataset.typing = String(keyboard)
      el.dataset.tight = String(keyboard && visible < 400) // no room for more than the question and the box
      const l = layoutFor({ width, full, height, keyboard, big: full >= ROOMY_HEIGHT })
      el.dataset.view = l.view
      el.toggleAttribute('data-roomy', l.view === 'roomy')
      el.toggleAttribute('data-one-row', l.oneRow)
      const px = (name: string, v: number) => el.style.setProperty(name, `${Math.round(v)}px`)
      el.style.setProperty('--scale', l.scale.toFixed(4))
      el.style.setProperty('--text', l.text.toFixed(4))
      px('--width', l.width)
      px('--height', height)
      px('--top', keyboard ? view?.offsetTop ?? 0 : 0)
      px('--sign-max', l.signMax)
      px('--told-max', l.toldMax)
      px('--stage-x', l.stageX)
      px('--column-x', l.columnX)
      px('--column', l.columnWidth)
      px('--bar-bottom', height - l.barTop - 128 * l.barSize)
      el.style.setProperty('--bar-size', l.barSize.toFixed(4))
      // The header and the sign are part of the drawing, so they need its units.
      px('--head-x', Math.floor(-l.stageX / l.scale)) // rounded outwards, so no gap shows at the edges
      px('--head', Math.ceil(l.width / l.scale) + 2)
      px('--slab-x', (l.columnX - l.stageX) / l.scale)
      px('--slab', l.columnWidth / l.scale)
      px('--slab-top', l.signTop)
      px('--to-middle', (l.width - 390 * l.scale) / 2 - l.stageX)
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
