/**
 * The first page's music: a slow evening on a warm electric piano, with a soft beat and a few plucked notes.
 * Written for this game and made in the browser. Major chords, no drones, no thumb piano, nothing low that rumbles.
 */
export const EVENING_BEAT = 60 / 74
const SLOT = EVENING_BEAT / 2
export const EVENING_LASTS = 8 * 4 * EVENING_BEAT
export type Evening = 'dusk' | 'lane' | 'roof' | 'quiet'
interface Note { at: number; midi: number; voice: 'keys' | 'bass' | 'pluck' | 'kick' | 'brush'; loud: number; lasts: number }

/** One letter for each half beat, "." is quiet, and ' means one octave up. */
export const EVENING: Record<Evening, { chords: string; tune: string }> = {
  dusk: { chords: 'F E D C F G A C', tune: "..E.G.A. G....... ..D.E.G. E....... ..E.G.A. C'..A.G.. E...D... C......." },
  lane: { chords: 'C A F G C A D G', tune: "C'...A.G. A....... G...E.D. E....... ..A.C'.A. G...A... E...G... D......." },
  roof: { chords: 'F G E A D G C C', tune: '....E.G. ........ ....D.E. ........ ....A.G. ....E.D. ........ C.......' },
  quiet: { chords: 'F C D C F G C C', tune: '' },
}
/** The bass note, then the four notes of the right hand. */
const CHORDS: Record<string, [bass: number, ...keys: number[]]> = {
  C: [48, 59, 64, 67, 71], D: [50, 60, 65, 69, 72], E: [52, 59, 62, 67, 71], F: [53, 60, 64, 69, 72], G: [55, 59, 62, 64, 69], A: [57, 60, 64, 67, 72],
}
const PITCH: Record<string, number> = { C: 60, D: 62, E: 64, G: 67, A: 69 }

export function eveningScore(part: Evening): Note[] {
  const { chords, tune } = EVENING[part], notes: Note[] = []
  chords.split(' ').forEach((name, bar) => {
    const [bass, ...keys] = CHORDS[name], t = bar * 8 * SLOT
    keys.forEach((midi, i) => notes.push({ at: t + i * 0.018, midi, voice: 'keys', loud: 0.085, lasts: 2.9 }))
    keys.slice(1).forEach((midi, i) => notes.push({ at: t + 5 * SLOT + i * 0.012, midi, voice: 'keys', loud: 0.045, lasts: 1.3 }))
    notes.push({ at: t, midi: bass, voice: 'bass', loud: 0.17, lasts: 1.5 }, { at: t + 5 * SLOT, midi: bass, voice: 'bass', loud: 0.1, lasts: 0.9 })
    if (part === 'quiet') return
    for (const slot of [0, 5]) notes.push({ at: t + slot * SLOT, midi: 45, voice: 'kick', loud: slot ? 0.12 : 0.18, lasts: 0.2 })
    for (const slot of [2, 6]) notes.push({ at: t + slot * SLOT, midi: 0, voice: 'brush', loud: 0.05, lasts: 0.14 })
    for (const slot of [1, 3, 5, 7]) notes.push({ at: t + (slot + 0.14) * SLOT, midi: 0, voice: 'brush', loud: 0.012, lasts: 0.05 })
  })
  ;(tune.replaceAll(' ', '').match(/[A-G.]'?/g) ?? []).forEach((letter, slot) => {
    if (letter !== '.') notes.push({ at: (slot + (slot % 2 ? 0.14 : 0)) * SLOT, midi: PITCH[letter[0]] + (letter[1] ? 12 : 0), voice: 'pluck', loud: 0.12, lasts: 1.5 })
  })
  return notes.sort((a, b) => a.at - b.at)
}
/** Starts with the first tune. After that any other part, so it never turns into a short loop. */
export function eveningNext(before: readonly Evening[], random: () => number = Math.random): Evening {
  const now = before.at(-1)
  if (now === undefined) return 'dusk'
  const from = (Object.keys(EVENING) as Evening[]).filter((p) => p !== now && p !== before.at(-2))
  return from[Math.floor(random() * from.length)]
}

export function eveningPerform(ctx: BaseAudioContext, part: Evening): void {
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 2400; soft.Q.value = 0.3
  soft.connect(ctx.destination)
  const air = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate), data = air.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const fade = (at: number, loud: number, rise: number, lasts: number) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(loud, at + rise)
    g.gain.exponentialRampToValueAtTime(0.0001, at + lasts)
    g.connect(soft)
    return g
  }
  const ring = (at: number, pitch: number, loud: number, rise: number, lasts: number, type: OscillatorType = 'sine') => {
    const o = ctx.createOscillator()
    o.type = type; o.frequency.value = pitch
    o.connect(fade(at, loud, rise, lasts)); o.start(at); o.stop(at + lasts)
  }
  for (const { at, midi, voice, loud, lasts } of eveningScore(part)) {
    const pitch = 440 * 2 ** ((midi - 69) / 12)
    if (voice === 'keys') { ring(at, pitch, loud, 0.018, lasts); ring(at, pitch * 1.003, loud * 0.5, 0.03, lasts); ring(at, pitch * 2, loud * 0.16, 0.01, lasts * 0.4) }
    else if (voice === 'bass') { ring(at, pitch, loud, 0.02, lasts); ring(at, pitch * 2, loud * 0.3, 0.015, lasts * 0.6) }
    else if (voice === 'pluck') { ring(at, pitch, loud, 0.008, lasts, 'triangle'); ring(at, pitch * 2, loud * 0.12, 0.005, lasts * 0.3) }
    else if (voice === 'kick') {
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(pitch * 1.3, at); o.frequency.exponentialRampToValueAtTime(pitch * 0.75, at + 0.1)
      o.connect(fade(at, loud, 0.006, lasts)); o.start(at); o.stop(at + lasts)
    } else {
      const n = ctx.createBufferSource()
      n.buffer = air; n.connect(fade(at, loud, 0.012, lasts)); n.start(at); n.stop(at + lasts)
    }
  }
}
