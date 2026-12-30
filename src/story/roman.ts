import { everyday, TYPED } from './everyday'
import { SPELL } from './spell'

/* Hindi in English letters, the way people type it to each other. Made by code from the Hindi text, word for word,
   so the recording of the Hindi line still fits, the word being said still lights up, and no number or name can change. */
const CONS: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' }
const DOTTED: Record<string, string> = { ज: 'z', फ: 'f' }
const VOWEL: Record<string, string> = { आ: 'A', इ: 'i', ई: 'I', उ: 'u', ऊ: 'U', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e', अ: 'a', 'ा': 'A', 'ि': 'i', 'ी': 'I', 'ु': 'u', 'ू': 'U', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' }
/** One sound: consonants, then a vowel. `own` is a vowel nobody wrote, which may be silent. */
interface Bit { c: string; v: string; own?: boolean; many?: boolean; nose?: boolean; alone?: boolean }

function bits(word: string): Bit[] {
  const out: Bit[] = []; let joined = false
  for (let i = 0; i < word.length; i++) {
    const ch = word[i], last = out.at(-1)
    if (CONS[ch]) {
      const dot = word[i + 1] === '\u093c', c = (dot && DOTTED[ch]) || CONS[ch]
      if (dot) i++
      if (joined && last) { last.c = last.c === 'j' && ch === 'ञ' ? 'gy' : last.c + c; last.many = true; last.v = 'a'; last.own = true } else out.push({ c, v: 'a', own: true })
      joined = false
    } else if (ch === '\u094d') { joined = true; if (last) { last.v = ''; last.own = false } }
    else if (ch === 'ं' || ch === 'ँ') { if (last) last.nose = true }
    else if (VOWEL[ch]) { if (last && ch >= '\u093e') { last.v = VOWEL[ch]; last.own = false } else out.push({ c: '', v: VOWEL[ch], alone: true }) }
  }
  return out
}
function byRule(word: string): string {
  const all = bits(word), n = all.length, end = all[n - 1]
  if (!end) return word
  // The unwritten "a" is silent at the end of a word, and between two sounds that have vowels of their own.
  if (end.own && n > 1 && !end.nose && !(end.many && /[^y][yrv]$/.test(end.c))) end.v = ''
  for (let i = n - 2; i > 0; i--) if (all[i].own && !all[i].many && !all[i].nose && all[i - 1].v && all[i + 1].v && !all[i + 1].many) all[i].v = ''
  const beats = all.filter((b) => b.v).length
  let out = ''
  all.forEach((b, i) => {
    const next = all[i + 1], shut = !!next && !next.v && i === n - 2, one = beats === 1
    let v = b.v
    if (v === 'A') v = shut || (one && b.nose) || (i === 0 && b.alone) ? 'aa' : 'a'
    else if (v === 'I') v = shut && one ? 'ee' : 'i'
    else if (v === 'U') v = shut && one ? 'oo' : 'u'
    if (b.alone && i && b.v === 'e' && /[iIA]/.test(all[i - 1].v)) v = 'ye' // liye, aaye
    else if (b.alone && i && b.v === 'I' && /[aA]/.test(all[i - 1].v)) v = 'yi' // gayi, aayi
    else if (b.alone && i && b.v === 'e' && all[i - 1].v === 'a') v = 'ye' // gaye
    out += (i === 0 && b.c === 'v' && /^[aAo]/.test(b.v) ? 'w' : b.c) + v
    if (b.nose) out += next && /^[pbm]/.test(next.c) ? 'm' : !next && b.v === 'e' ? 'in' : 'n'
  })
  // The way it sounds and is typed: pehla, not pahla. Kuch, not kuchh.
  return out.replace(/ah(?=[bcdgjklmnprstvz])/, 'eh').replace(/chchh/g, 'cch').replace(/chh$/, 'ch')
}
const learnt: Record<string, string> = {}
/** Spellings that came with a story, for names and English words this game has never seen. */
export const learn = (more: Record<string, string> = {}): void => { Object.assign(learnt, more) }
/** One Hindi word in English letters. */
export function romanWord(word: string): string {
  const w = word.normalize('NFC')
  return SPELL[w] ?? TYPED[w] ?? learnt[w] ?? byRule(w)
}
const WORD = /[\u0900-\u0963\u0970-\u097f\u200c\u200d]+/g
/** Every Hindi word in a text. */
export const hindiWords = (text: string): string[] => text.normalize('NFC').match(WORD) ?? []
/** A whole text: Hindi words change, everything else stays. */
export function roman(text: string): string {
  if (!/[\u0900-\u097f]/.test(text)) return text
  return everyday(text).replace(WORD, (w) => romanWord(w)).replaceAll('।', '.').replace(/(^|[.!?…]["”]?\s+|^["“*]+|[.!?…]\*?\s+["“*]*|["“])([a-z])/g, (_, before: string, c: string) => before + c.toUpperCase())
}

/** A spelling that came from outside is one short word in plain letters. */
export const SPELLED = /^[A-Za-z][A-Za-z'.-]{0,23}$/
/** Hindi words the game spells only by rule. Names and English words among them can come out odd. */
export const unknownWords = (texts: string[]): string[] => [...new Set(texts.flatMap(hindiWords))].filter((w) => !SPELL[w] && !TYPED[everyday(w)])
const bones = (t: string) => t.toLowerCase().replace(/ph/g, 'f').replace(/ch|sh|th|c(?=[eiy])/g, (x) => (x === 'th' ? 't' : 's')).replace(/ck|[cqk]/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/j/g, 'g').replace(/w/g, 'v').replace(/[^bdfgklmnprstv]/g, '').replace(/(.)\1+/g, '$1')
/** Whether a spelling says the same word: its hard sounds come in the same order as in the Hindi. */
export function sameWord(hindi: string, spelled: string): boolean {
  if (!SPELLED.test(spelled)) return false
  const a = bones(byRule(hindi.normalize('NFC'))), b = bones(spelled); let row = new Array<number>(b.length + 1).fill(0)
  for (const c of a) { const next = [0]; for (let j = 1; j <= b.length; j++) next[j] = c === b[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]); row = next }
  return Math.max(a.length, b.length) > 0 && row[b.length] / Math.max(a.length, b.length) >= 0.6
}
