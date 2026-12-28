/**
 * Background music: a light plucked tune, written for this game and made in the browser, so there is no file to load or license.
 * Calm speed, one happy key, no low rumble, no long drones and no sudden sounds, because those are what made the old music creepy.
 * Each part is drawn once ahead of time, so playing it costs almost nothing.
 */

export const BEAT = 60 / 88
const BARS = 8, SLOT = BEAT / 2 // eight slots in a bar
export const PART_LASTS = BARS * 4 * BEAT
const TAIL = 1.5, RATE = 24000

type Voice = 'tune' | 'strum' | 'bass' | 'shake'
export interface Note { at: number; midi: number; voice: Voice; loud: number }
export type Part = 'walk' | 'wonder' | 'skip' | 'rest'

/** One letter for each half beat, "." is quiet, and ' means one octave up. */
export const PARTS: Record<Part, { chords: string; tune: string }> = {
  walk: { chords: 'C A F G C A F C', tune: "E.G.A.G. E..CD... A.C'.A.G. D....... E.G.A.C'. A.GE.... D.E.D... C......." },
  wonder: { chords: 'F C A F C A F G', tune: "C'..A..G. G...E... E.G.A... ........ G..E..D. C...E... A.G.F... G......." },
  skip: { chords: 'C F C G A F G C', tune: "G..G.E.. A..A.G.. E.D.C... D....... C'..C'.A. A.G.A... G.E.D... C...G..." },
  rest: { chords: 'F C F C A F G C', tune: '' },
}
const PITCH: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 }
/** The root for the bass, then three close notes for the strum. */
const CHORDS: Record<string, [bass: number, fifth: number, ...strum: number[]]> = {
  C: [48, 55, 64, 67, 72], A: [57, 52, 64, 69, 72], F: [53, 48, 65, 69, 72], G: [55, 50, 62, 67, 71],
}

/** A small wobble in time and loudness that is the same each time, so it sounds played by hand. */
const hand = (n: number): number => (Math.sin(n * 12.9898) * 43758.5453) % 1

export function score(part: Part): Note[] {
  const { chords, tune } = PARTS[part], notes: Note[] = []
  const add = (slot: number, midi: number, voice: Voice, loud: number, late = 0) => {
    const swing = slot % 2 ? SLOT * 0.18 : 0
    notes.push({ at: slot * SLOT + swing + late + (slot ? Math.abs(hand(slot + midi)) * 0.012 : 0), midi, voice, loud: loud * (1 + hand(slot * 7 + midi) * 0.12) })
  }
  chords.split(' ').forEach((name, bar) => {
    const [bass, fifth, ...strum] = CHORDS[name], first = bar * 8
    add(first, bass, 'bass', 0.3)
    add(first + 4, fifth, 'bass', 0.22)
    // A soft strum between the bass notes, one string just after the other.
    for (const slot of bar % 2 ? [2, 6, 7] : [2, 6]) strum.forEach((midi, i) => add(first + slot, midi, 'strum', slot === 7 ? 0.045 : 0.075, i * 0.014))
    for (const slot of [2, 5, 6]) add(first + slot, 72, 'shake', slot === 5 ? 0.012 : 0.022)
  })
  ;(tune.replaceAll(' ', '').match(/[A-G.]'?/g) ?? []).forEach((letter, slot) => {
    if (letter !== '.') add(slot, PITCH[letter[0]] + (letter[1] ? 12 : 0), 'tune', slot % 8 ? 0.2 : 0.24)
  })
  return notes.sort((a, b) => a.at - b.at)
}

/** A tune, then a rest from it, then a different tune. */
export function nextPart(now: Part | null, lastTune: Part | null, random: () => number = Math.random): Part {
  if (now === null) return 'walk'
  if (now !== 'rest') return 'rest'
  const others = (['walk', 'wonder', 'skip'] as const).filter((p) => p !== lastTune)
  return others[Math.floor(random() * others.length)]
}

/** Puts every note of a part on a studio, ready to play. */
export function perform(ctx: BaseAudioContext, part: Part): void {
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 3200; soft.Q.value = 0.4
  soft.connect(ctx.destination)
  const grain = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.1), ctx.sampleRate), data = grain.getChannelData(0)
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
  for (const { at, midi, voice, loud } of score(part)) {
    const pitch = 440 * 2 ** ((midi - 69) / 12)
    if (voice === 'tune') { // a thumb piano: round, with a tiny click of metal on the front
      ring(at, pitch, loud, 0.006, 0.95); ring(at, pitch * 2, loud * 0.16, 0.004, 0.4); ring(at, pitch * 5.4, loud * 0.05, 0.002, 0.07)
    } else if (voice === 'strum') ring(at, pitch, loud, 0.005, 0.34, 'triangle')
    else if (voice === 'bass') { ring(at, pitch, loud, 0.012, 0.6); ring(at, pitch * 2, loud * 0.22, 0.01, 0.35) }
    else {
      const n = ctx.createBufferSource()
      n.buffer = grain; n.connect(fade(at, loud, 0.012, 0.07)); n.start(at); n.stop(at + 0.08)
    }
  }
}

/** Plays parts one after another until it is stopped. */
export function makePlayer(ctx: BaseAudioContext, out: AudioNode, Offline: typeof OfflineAudioContext) {
  const drawn = new Map<Part, Promise<AudioBuffer>>(), sounding = new Set<AudioBufferSourceNode>()
  const draw = (part: Part) => {
    if (!drawn.has(part)) {
      const paper = new Offline(1, Math.ceil((PART_LASTS + TAIL) * RATE), RATE)
      perform(paper, part)
      drawn.set(part, paper.startRendering())
    }
    return drawn.get(part)!
  }
  const level = ctx.createGain()
  level.connect(out)
  let run = 0, timer: ReturnType<typeof setTimeout> | undefined
  let now: Part | null = null, lastTune: Part | null = null

  const go = async (mine: number, at: number) => {
    const part = nextPart(now, lastTune)
    let buffer: AudioBuffer
    try { buffer = await draw(part) } catch { return } // too old to draw it: the game goes on without music
    if (mine !== run) return
    now = part
    if (part !== 'rest') lastTune = part
    const start = Math.max(at, ctx.currentTime + 0.05), n = ctx.createBufferSource()
    n.buffer = buffer; n.connect(level); n.start(start)
    sounding.add(n); n.onended = () => sounding.delete(n)
    const soon = () => { // the clock stands still while the page is hidden, so look at it instead of trusting a timer
      if (mine !== run) return
      if (start + PART_LASTS - ctx.currentTime < 3) void go(mine, start + PART_LASTS)
      else timer = setTimeout(soon, 1000)
    }
    timer = setTimeout(soon, 1000)
  }
  return {
    start() {
      if (run % 2) return
      run++; now = null
      level.gain.cancelScheduledValues(ctx.currentTime)
      level.gain.setValueAtTime(0.0001, ctx.currentTime)
      level.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2)
      void go(run, ctx.currentTime + 0.1)
    },
    stop() {
      if (!(run % 2)) return
      run++
      clearTimeout(timer)
      sounding.forEach((n) => { n.onended = null; n.stop() })
      sounding.clear()
    },
    /** Steps back for a moment, so the sound that matters is clear. */
    duck(lasts: number) {
      if (!(run % 2)) return
      const t = ctx.currentTime
      level.gain.cancelScheduledValues(t)
      level.gain.setTargetAtTime(0.35, t, 0.04)
      level.gain.setTargetAtTime(1, t + lasts, 0.35)
    },
  }
}
