interface GoogleId {
  initialize(options: { client_id: string; callback: (answer: { credential: string }) => void; ux_mode: 'popup'; auto_select: false; use_fedcm_for_button: boolean }): void
  renderButton(box: HTMLElement, look: Record<string, string>): void
}
declare global { interface Window { google?: { accounts: { id: GoogleId } } } }

const LIMIT = 10_000 // ms
let ready: Promise<GoogleId> | null = null
let heard: (credential: string) => void = () => {}

/** Google's own script, from Google's own address: they don't allow copies. It loads only on a page that asks for a sign-in. */
function load(clientId: string): Promise<GoogleId> {
  ready ??= new Promise<GoogleId>((done, fail) => {
    const script = document.createElement('script')
    const timer = setTimeout(() => fail(new Error('too slow')), LIMIT)
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onerror = () => fail(new Error('blocked'))
    script.onload = () => {
      clearTimeout(timer)
      const id = window.google?.accounts.id
      if (!id) { fail(new Error('empty')); return }
      // Google asks for this once per page, so the callback stays the same and passes the note on.
      id.initialize({ client_id: clientId, callback: ({ credential }) => heard(credential), ux_mode: 'popup', auto_select: false, use_fedcm_for_button: true })
      done(id)
    }
    document.head.append(script)
  }).catch((problem) => { ready = null; throw problem })
  return ready
}

/** Draws Google's button in the box, and passes on the signed note when the player signs in. */
export async function drawGoogleButton(box: HTMLElement, clientId: string, onCredential: (credential: string) => void): Promise<void> {
  const id = await load(clientId)
  heard = onCredential
  id.renderButton(box, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: String(Math.min(320, Math.floor(box.clientWidth) || 260)) })
}
