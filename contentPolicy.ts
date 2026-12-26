import type { Plugin } from 'vite'

/** What the browser may load on our page. Anything not named here is blocked, so a script that sneaks in can't run or send data away. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  // The cave's drawings carry their own styles, so inline styles stay allowed. Scripts don't.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

export function addPolicy(html: string): string {
  const spot = '<meta charset="UTF-8" />'
  if (!html.includes(spot)) throw new Error('index.html needs its charset line, because the content policy goes right after it')
  return html.replace(spot, `${spot}\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`)
}

/** Only in the built game: the development server needs inline scripts to reload the page. */
export const contentPolicy = (): Plugin => ({ name: 'content-policy', apply: 'build', transformIndexHtml: { order: 'post', handler: addPolicy } })
