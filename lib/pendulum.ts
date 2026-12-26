// The spherical pendulum of the Pendule simple project: the mass swings freely around a ball joint.
// Pivot at the origin, z upwards, SI units.
const G = 9.81
export const L = 1
const START = (55 * Math.PI) / 180, THROW = 1.6

export type State = [x: number, y: number, z: number, vx: number, vy: number, vz: number]

export const start = (): State => [L * Math.sin(START), 0, -L * Math.cos(START), 0, THROW, 0]
export const energy = (e: State) => (e[3] ** 2 + e[4] ** 2 + e[5] ** 2) / 2 + G * e[2]
/** The speed this energy would give at the lowest point, the top of the colour scale. */
export const fastest = (e: State) => Math.max(0.1, Math.sqrt(2 * (energy(e) + G * L)))

/** The tension along r keeps the mass at the distance L. */
function slope([x, y, z, vx, vy, vz]: State): State {
  const pull = (vx * vx + vy * vy + vz * vz - G * z) / (L * L)
  return [vx, vy, vz, -pull * x, -pull * y, -G - pull * z]
}

/** Back onto the sphere, with a speed tangent to it. */
function settle(e: State): State {
  const k = L / Math.hypot(e[0], e[1], e[2])
  const [x, y, z] = [e[0] * k, e[1] * k, e[2] * k]
  const out = (e[3] * x + e[4] * y + e[5] * z) / (L * L)
  return [x, y, z, e[3] - out * x, e[4] - out * y, e[5] - out * z]
}

/** One Runge-Kutta 4 step, settled to stop rounding from adding up. */
export function step(e: State, h: number): State {
  const add = (k: State, u: number) => e.map((v, i) => v + u * k[i]) as State
  const a = slope(e), b = slope(add(a, h / 2)), c = slope(add(b, h / 2)), d = slope(add(c, h))
  return settle(e.map((v, i) => v + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) as State)
}

type Point = [x: number, y: number, z: number]

/** Where a held mass goes: the near side of the sphere under the pointer, or its closest point beside it. */
export function hold(from: Point, towards: Point): State {
  const n = Math.hypot(...towards), u = towards.map((v) => v / n)
  const b = from[0] * u[0] + from[1] * u[1] + from[2] * u[2]
  const inside = b * b - (from[0] ** 2 + from[1] ** 2 + from[2] ** 2 - L * L)
  const far = -b - Math.sqrt(Math.max(0, inside))
  return settle([from[0] + far * u[0], from[1] + far * u[1], from[2] + far * u[2], 0, 0, 0])
}

/** Lets go with the speed of the hand over its last 80 ms, 6 m/s at most. A hand that has stopped just drops it. */
export function release(path: { at: State; time: number }[], now: number): State {
  const end = path[path.length - 1], begin = path.find((q) => end.time - q.time <= 80) ?? end
  const seconds = (end.time - begin.time) / 1000
  if (seconds <= 0 || now - end.time > 120) return end.at
  const v = [0, 1, 2].map((i) => (end.at[i] - begin.at[i]) / seconds)
  const k = Math.min(1, 6 / Math.max(1e-9, Math.hypot(...v)))
  return settle([end.at[0], end.at[1], end.at[2], v[0] * k, v[1] * k, v[2] * k])
}
