// The opening sound: a slow organ melody that swells, then waves on a beach. Original, and made
// entirely by the browser, so there is no recording to load or to license.

/** Seconds from the first note to silence. */
export const LENGTH = 38
const BAR = 3.6
const WAVES = 4 * BAR - 1

const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Per bar: the bass, the held chord, and the six notes that turn above it. MIDI numbers. */
const bars: [bass: number, chord: number[], turn: number[]][] = [
  [38, [57, 62], [74, 69, 76, 69, 77, 69]],
  [34, [58, 62, 65], [74, 70, 77, 70, 81, 70]],
  [41, [57, 60, 65], [76, 72, 77, 72, 84, 72]],
  [36, [55, 60, 64, 67], [79, 72, 76, 72, 86, 79]],
  [38, [50, 57, 62, 65, 69], [81]],
]

function noise(ctx: BaseAudioContext, seconds: number, shape: (u: number) => number, channels = 2) {
  const buffer = ctx.createBuffer(channels, ctx.sampleRate * seconds, ctx.sampleRate)
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length)
  }
  return buffer
}

/** Schedules the whole piece on `out`, starting at `t0`. */
export function play(ctx: BaseAudioContext, out: AudioNode, t0: number) {
  const organ = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver()
  hall.buffer = noise(ctx, 4, (u) => (1 - u) ** 3)
  dry.gain.value = 0.55
  wet.gain.value = 0.5
  organ.connect(dry).connect(out)
  organ.connect(hall).connect(wet).connect(out)
  // One long swell over the four bars, then the last chord sinks under the waves.
  organ.gain.setValueAtTime(0.28, t0)
  organ.gain.exponentialRampToValueAtTime(0.85, t0 + 4 * BAR)
  organ.gain.setTargetAtTime(0, t0 + 4 * BAR + 1.5, 2)

  // Sine partials at organ-stop ratios.
  const pipes = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.55, 0.22, 0.3, 0, 0.1, 0, 0.12]))
  const note = (midi: number, at: number, length: number, level: number, attack: number) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.setPeriodicWave(pipes)
    o.frequency.value = hertz(midi)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + attack)
    g.gain.setValueAtTime(level, at + Math.max(attack, length - 0.1))
    g.gain.setTargetAtTime(0, at + Math.max(attack, length - 0.1), 0.25)
    o.connect(g).connect(organ)
    o.start(at)
    o.stop(at + length + 2)
  }
  bars.forEach(([bass, chord, turn], i) => {
    const at = t0 + i * BAR, length = i === bars.length - 1 ? 7 : BAR
    note(bass, at, length, 0.22, 0.5)
    for (const midi of chord) note(midi, at, length, 0.05, 0.9)
    const each = turn.length > 1 ? BAR / turn.length : length
    turn.forEach((midi, k) => note(midi, at + k * each, each, 0.075, 0.03))
  })

  // The beach: three waves, each one rolling in low, breaking bright, and drawing back.
  const surf = ctx.createBufferSource(), low = ctx.createBiquadFilter(), tide = ctx.createGain()
  surf.buffer = noise(ctx, 5, () => 1)
  surf.loop = true
  low.type = "lowpass"
  low.frequency.setValueAtTime(300, t0)
  tide.gain.setValueAtTime(0, t0)
  for (let k = 0; k < 3; k++) {
    const at = t0 + WAVES + k * 7.4, crest = [0.2, 0.26, 0.16][k]
    tide.gain.setTargetAtTime(crest, at, 1.1)
    low.frequency.setTargetAtTime(2600, at + 1, 0.8)
    tide.gain.setTargetAtTime(k === 2 ? 0 : 0.035, at + 3.4, 1.5)
    low.frequency.setTargetAtTime(420, at + 3.4, 1.3)
  }
  surf.connect(low).connect(tide).connect(out)
  surf.start(t0 + WAVES)
  surf.stop(t0 + LENGTH)
}
