// The opening sound: a church organ builds over a ticking clock, stops dead, and leaves its echo
// over waves on a beach. Original, and made entirely by the browser, so there is no recording to
// load or to license.

/** Seconds from the first note to silence. */
export const LENGTH = 45
const BEAT = 0.9
const BAR = 3 * BEAT
/** The last chord is held, then the organ stops here. */
const STOP = 8 * BAR + 4.4

const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Per bar: the pedal, the held chord, and what alternates with the high E. MIDI numbers. */
const HIGH_E = 76
const bars: [pedal: number, chord: number[], tune: [number, number, number]][] = [
  [45, [], [72, 69, 71]],
  [43, [], [71, 67, 69]],
  [41, [57, 60], [69, 65, 67]],
  [38, [57, 65], [65, 69, 74]],
  [36, [55, 60, 64], [79, 72, 74]],
  [35, [55, 62, 67], [83, 74, 79]],
  [41, [57, 60, 65, 69], [84, 81, 79]],
  [40, [57, 59, 64, 71], [81, 83, 88]],
]
const last = { pedal: 33, chord: [45, 52, 57, 64, 69, 71, 76, 81, 88] }

/** Organ stops, as the strength of each harmonic. */
const STOPS = {
  flute: [0, 1, 0.12, 0.06],
  principal: [0, 1, 0.6, 0.3, 0.28, 0.08, 0.14, 0, 0.1],
  pedal: [0, 1, 0.75, 0.4, 0.35, 0.16, 0.14, 0.06, 0.1],
}

/** Noise that dies away by e^-fall, and loses its treble on the way when `dulls` is set. */
function noise(ctx: BaseAudioContext, seconds: number, fall = 0, dulls = false) {
  const n = Math.round(ctx.sampleRate * seconds), buffer = ctx.createBuffer(2, n, ctx.sampleRate), keep = Math.exp(-fall / n)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0, level = 1, y = 0; i < n; i++, level *= keep) {
      const open = dulls ? 0.5 * (1 - i / n) * (1 - i / n) + 0.04 : 1
      y += (Math.random() * 2 - 1 - y) * open
      data[i] = y * level
    }
  }
  return buffer
}

/** Schedules the whole piece on `out`, starting at `t0`. */
export function play(ctx: BaseAudioContext, out: AudioNode, t0: number) {
  // A stone church: a long echo that loses its treble as it fades.
  const church = ctx.createConvolver(), wet = ctx.createGain(), dry = ctx.createGain()
  church.buffer = noise(ctx, 4.5, 5, true)
  dry.gain.value = 0.5
  wet.gain.value = 0.75

  // The swell box opens over the eight bars.
  const swell = ctx.createGain(), box = ctx.createBiquadFilter()
  box.type = "lowpass"
  box.frequency.setValueAtTime(1100, t0)
  box.frequency.exponentialRampToValueAtTime(7500, t0 + 8 * BAR)
  swell.gain.setValueAtTime(0.55, t0)
  swell.gain.exponentialRampToValueAtTime(1, t0 + 8 * BAR)
  swell.connect(box)
  box.connect(dry).connect(out)
  box.connect(church).connect(wet).connect(out)

  const waves = Object.fromEntries(Object.entries(STOPS).map(([name, h]) => [name, ctx.createPeriodicWave(new Float32Array(h.length), new Float32Array(h))]))
  /** Two pipes a few cents apart, one on each side. */
  const pipe = (stop: keyof typeof STOPS, midi: number, at: number, length: number, level: number, attack = 0.04) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + attack)
    g.gain.setValueAtTime(level, at + length - 0.03)
    g.gain.linearRampToValueAtTime(0, at + length + 0.05)
    g.connect(swell)
    for (const side of [-1, 1]) {
      const o = ctx.createOscillator(), pan = ctx.createStereoPanner()
      o.setPeriodicWave(waves[stop])
      o.frequency.value = hertz(midi)
      o.detune.value = side * 3
      pan.pan.value = side * 0.45
      o.connect(pan).connect(g)
      o.start(at)
      o.stop(at + length + 0.1)
    }
  }

  // The high E sounds under every chord. It is what the ear holds on to.
  pipe("flute", HIGH_E, t0, 8 * BAR, 0.035, 2)
  bars.forEach(([pedal, chord, tune], i) => {
    const at = t0 + i * BAR
    pipe("pedal", pedal, at, BAR, i < 2 ? 0.05 : 0.1, 0.12)
    if (i >= 4) pipe("pedal", pedal - 12, at, BAR, 0.1, 0.12)
    for (const midi of chord) pipe("principal", midi, at, BAR, 0.03, 0.25)
    tune.forEach((midi, k) => {
      const beat = at + k * BEAT
      pipe("flute", midi, beat, BEAT / 2, 0.11)
      pipe("flute", HIGH_E, beat + BEAT / 2, BEAT / 2, 0.075)
      if (i >= 4) {
        pipe("principal", midi, beat, BEAT / 2, 0.05)
        pipe("principal", midi - 12, beat, BEAT, 0.04)
      }
      if (i >= 6) pipe("principal", midi + 12, beat, BEAT / 2, 0.025)
    })
  })
  const end = t0 + 8 * BAR
  for (const midi of [last.pedal, last.pedal - 12]) pipe("pedal", midi, end, STOP - 8 * BAR, 0.13, 0.08)
  for (const midi of last.chord) pipe("principal", midi, end, STOP - 8 * BAR, 0.042, 0.06)

  // The clock, one tick per beat, tick and tock a little apart. It stops with the organ.
  const click = noise(ctx, 0.05, 30)
  for (let k = 0; k * BEAT < STOP - 0.1; k++) {
    const tick = ctx.createBufferSource(), body = ctx.createBiquadFilter(), g = ctx.createGain()
    tick.buffer = click
    body.type = "bandpass"
    body.frequency.value = k % 2 ? 1900 : 2500
    body.Q.value = 7
    g.gain.value = 0.3
    tick.connect(body).connect(g)
    g.connect(out)
    g.connect(church)
    tick.start(t0 + k * BEAT)
  }

  // The beach: each wave rolls in low, breaks bright, and draws back.
  const surf = ctx.createBufferSource(), low = ctx.createBiquadFilter(), tide = ctx.createGain()
  surf.buffer = noise(ctx, 3)
  surf.loop = true
  low.type = "lowpass"
  low.frequency.setValueAtTime(300, t0)
  tide.gain.setValueAtTime(0, t0)
  for (let k = 0; k < 3; k++) {
    const at = t0 + STOP - 0.8 + k * 6.3, crest = [0.19, 0.25, 0.16][k]
    tide.gain.setTargetAtTime(crest, at, 1)
    low.frequency.setTargetAtTime(2600, at + 0.8, 0.7)
    tide.gain.setTargetAtTime(k === 2 ? 0 : 0.035, at + 3, 1.1)
    low.frequency.setTargetAtTime(420, at + 3, 1)
  }
  surf.connect(low).connect(tide).connect(out)
  surf.start(t0 + STOP - 1)
  surf.stop(t0 + LENGTH)
}
