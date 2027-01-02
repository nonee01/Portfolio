// One continuous camera take. Each shot holds with a slow drift, then whips to the next.
// The machines stand 16 m apart on the same floor, so nothing is ever cut or cross-faded.

export type Pose = {
  /** What the camera looks at, in metres. */
  at: [number, number, number]
  /** Azimuth and elevation in degrees, distance in metres. */
  az: number
  el: number
  dist: number
  /** Pressure colours and airflow on the car, 0 to 1. */
  jet: number
  air: number
  /** Station: parts pulled apart, cradle tipped over the bin. */
  burst: number
  tip: number
  /** Gear motor: how far the cutting plane has gone in, shafts drawn out. */
  cut: number
  spread: number
  /** Slides the picture right and up, to leave room for the text. */
  shift: number
  /** How much closer the camera comes on a tall screen, where width is what limits it. */
  tall: number
}

type Shot = { from: Partial<Pose>; drift?: Partial<Pose> }

const rest: Pose = { at: [0, 0, 0.5], az: 0, el: 10, dist: 10, jet: 0, air: 0, burst: 0, tip: 0, cut: 0, spread: 0, shift: 1, tall: 1 }

export const STATION = 16
export const GEAR = 32
export const QUADRANT = 48
export const PENDULUM = 64

const shots: Shot[] = [
  { from: { at: [0, 0, 0.55], az: 218, el: 11, dist: 10.6, air: 0.3, shift: 0 }, drift: { az: 226, dist: 10.2 } },
  { from: { at: [0.1, 0, 0.1], az: 262, el: 7, dist: 11.5, jet: 1, air: 1, shift: 0, tall: 0.9 }, drift: { az: 276 } },
  { from: { at: [STATION, 0, 1.35], az: 236, el: 16, dist: 11, tall: 0.73 }, drift: { az: 246 } },
  { from: { at: [STATION, 0, 1.9], az: 252, el: 17, dist: 17.5, burst: 1, tall: 0.88 }, drift: { az: 272, dist: 16.8 } },
  { from: { at: [STATION - 0.3, 0, 1.4], az: 288, el: 20, dist: 10.6, tip: 0, tall: 0.8 }, drift: { az: 298, tip: 1 } },
  { from: { at: [GEAR, 0, 1.4], az: 238, el: 14, dist: 11.5, tall: 0.61 }, drift: { az: 247 } },
  { from: { at: [GEAR, 0, 1.4], az: 262, el: 5, dist: 10.5, cut: 0.35, tall: 0.69 }, drift: { az: 268, cut: 1 } },
  { from: { at: [GEAR + 1.1, 0, 2.3], az: 274, el: 8, dist: 11.5, cut: 1, spread: 1 }, drift: { az: 290 } },
  { from: { at: [QUADRANT, 0, 0.9], az: 290, el: 30, dist: 14.5, tall: 0.8 }, drift: { az: 299, dist: 14 } },
  // Through the board, in the order the current goes. Millimetres of the bench are (x - 27, y - 38, z + 12) * 0.024 here.
  { from: { at: [QUADRANT - 1, 1.4, 0.7], az: 262, el: 46, dist: 4.8, jet: 1, air: 1, tall: 0.7 }, drift: { az: 268, dist: 4.5 } },
  { from: { at: [QUADRANT + 0.05, 1.6, 0.7], az: 262, el: 44, dist: 4.6, jet: 1, air: 1, tall: 0.7 }, drift: { az: 270, dist: 4.3 } },
  { from: { at: [QUADRANT - 1.4, -0.4, 1.3], az: 236, el: 26, dist: 9, jet: 1, air: 1, tall: 0.7 }, drift: { az: 244 } },
  { from: { at: [QUADRANT + 1.05, 1.5, 0.6], az: 272, el: 60, dist: 5, jet: 1, air: 1, shift: 2, tall: 0.7 }, drift: { az: 264, dist: 4.7 } },
  { from: { at: [QUADRANT - 0.7, 1.2, 0.6], az: 266, el: 52, dist: 5.4, jet: 1, air: 0.35, tall: 0.7 }, drift: { az: 272 } },
  { from: { at: [QUADRANT, 0.35, 0.4], az: 282, el: 57, dist: 14.2, jet: 1, air: 1, tall: 0.75 }, drift: { az: 274, dist: 13.9 } },
  // The feet stand at 55, 175 and 295 degrees. These angles keep every leg clear of the mass.
  { from: { at: [PENDULUM, 0, 1.75], az: 316, el: 14, dist: 15, jet: 1, shift: 1.6, tall: 0.75 }, drift: { az: 334, dist: 14.4 } },
  { from: { at: [PENDULUM, 0, 0.9], az: 346, el: 58, dist: 14.5, jet: 1, shift: 1.4, tall: 0.75 }, drift: { az: 366, dist: 13.8 } },
]

export const SHOTS = shots.length
const HOLD = 1
const WHIP = 0.7

const starts = shots.map((s) => ({ ...rest, ...s.from }))
const ends = shots.map((s, i) => ({ ...starts[i], ...s.drift }))

/** Zero speed and zero acceleration at both ends. */
export const ease = (u: number) => u * u * u * (6 * u * u - 15 * u + 10)

function mix(a: Pose, b: Pose, u: number): Pose {
  const m = (x: number, y: number) => x + (y - x) * u
  return {
    at: [m(a.at[0], b.at[0]), m(a.at[1], b.at[1]), m(a.at[2], b.at[2])],
    az: m(a.az, b.az), el: m(a.el, b.el), dist: m(a.dist, b.dist), jet: m(a.jet, b.jet), air: m(a.air, b.air),
    burst: m(a.burst, b.burst), tip: m(a.tip, b.tip), cut: m(a.cut, b.cut), spread: m(a.spread, b.spread), shift: m(a.shift, b.shift), tall: m(a.tall, b.tall),
  }
}

/** The pose at progress p from 0 to 1, and the shot the text should describe. */
export function take(p: number): { pose: Pose; shot: number } {
  const length = SHOTS * HOLD + (SHOTS - 1) * WHIP
  const s = Math.min(1, Math.max(0, p)) * length
  const i = Math.min(SHOTS - 1, Math.floor(s / (HOLD + WHIP)))
  const u = s - i * (HOLD + WHIP)
  if (u <= HOLD || i === SHOTS - 1) return { pose: mix(starts[i], ends[i], Math.min(1, u / HOLD)), shot: i }
  const w = (u - HOLD) / WHIP
  const pose = mix(ends[i], starts[i + 1], ease(w))
  // Rise a little on the long trips between two machines.
  const trip = Math.abs(starts[i + 1].at[0] - ends[i].at[0]) > 5 ? Math.sin(Math.PI * ease(w)) : 0
  pose.dist *= 1 + 0.35 * trip
  pose.el += 6 * trip
  return { pose, shot: w < 0.5 ? i : i + 1 }
}

/** Progress at the middle of a shot, for links that jump to it. */
export const middle = (i: number) => (i * (HOLD + WHIP) + HOLD / 2) / (SHOTS * HOLD + (SHOTS - 1) * WHIP)
