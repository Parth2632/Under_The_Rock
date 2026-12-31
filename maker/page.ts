const SIGNS: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', ndash: '-', mdash: '-' }
/** The words of a web page, without its code. Only for finding a quote in it. */
export const wordsOf = (html: string): string => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(Math.min(parseInt(n, x ? 16 : 10) || 32, 0x10ffff))).replace(/&(\w+);/g, (all, name) => SIGNS[name] ?? all)
/** The same quotes, dashes and spaces every time, so a quote can be compared exactly. */
export const plain = (text: string): string => text
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').trim()
