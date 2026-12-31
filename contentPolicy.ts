import type { Plugin } from 'vite'

/** Google's sign-in button. Let in only when the game is built with sign-in on. */
const GOOGLE = 'https://accounts.google.com/gsi/'

/** What the browser may load on our page. Anything not named here is blocked, so a script that sneaks in can't run or send data away. */
const policy = (signIn: boolean, home: string) => [
  "default-src 'none'",
  `script-src 'self'${signIn ? ` ${GOOGLE}client` : ''}`,
  // The cave's drawings carry their own styles, so inline styles stay allowed. Scripts don't.
  `style-src 'self' 'unsafe-inline'${signIn ? ` ${GOOGLE}style` : ''}`,
  `img-src 'self' data:${home ? ` ${home}icon.svg` : ''}`, // see src/home.ts
  "font-src 'self'",
  `connect-src 'self'${signIn ? ` ${GOOGLE}` : ''}`,
  ...(signIn ? [`frame-src ${GOOGLE}`] : []),
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

export function addPolicy(html: string, signIn = false, home = ''): string {
  const spot = '<meta charset="UTF-8" />'
  if (!html.includes(spot)) throw new Error('index.html needs its charset line, because the content policy goes right after it')
  return html.replace(spot, `${spot}\n    <meta http-equiv="Content-Security-Policy" content="${policy(signIn, home)}" />`)
}

/** Only in the built game: the development server needs inline scripts to reload the page. */
export const contentPolicy = (): Plugin => {
  let signIn = false, home = ''
  return {
    name: 'content-policy',
    apply: 'build',
    configResolved: ({ env }) => { signIn = Boolean(env.VITE_GOOGLE_CLIENT_ID); home = env.VITE_HOME ?? '' },
    transformIndexHtml: { order: 'post', handler: (html) => addPolicy(html, signIn, home) },
  }
}
