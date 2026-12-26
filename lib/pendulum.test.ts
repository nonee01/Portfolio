// Run with: node lib/pendulum.test.ts
import assert from "node:assert"
import { energy, fastest, hold, L, release, start, step } from "./pendulum.ts"

let e = start()
const e0 = energy(e), top = fastest(e) * 1.0001, spin = (s: typeof e) => s[0] * s[4] - s[1] * s[3], s0 = spin(e)
for (let k = 0; k < 240 * 600; k++) {
  e = step(e, 1 / 240)
  assert(Math.abs(Math.hypot(e[0], e[1], e[2]) - L) < 1e-12, "the rod changed length")
  assert(Math.hypot(e[3], e[4], e[5]) <= top, "faster than the colour scale")
}
assert(Math.abs(energy(e) / e0 - 1) < 1e-4 && Math.abs(spin(e) / s0 - 1) < 1e-4, "energy or angular momentum drifts")
console.log("pendulum keeps its length, energy and angular momentum for 10 minutes")

// Held: on the sphere, under the pointer when it can be, on the side facing us.
const speed = (s: typeof e) => Math.hypot(s[3], s[4], s[5])
const near = (a: number[], b: number[]) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-9, `${a} is not ${b}`))
near(hold([0, -5, 0], [0, 2, 0]), [0, -1, 0, 0, 0, 0])
near(hold([3, -5, 0], [0, 1, 0]), [1, 0, 0, 0, 0, 0])
// Thrown: tangent, capped at 6 m/s, and simply dropped by a hand that has stopped.
const path = [0, 20, 40, 60].map((time) => ({ time, at: hold([time / 500, -5, 0], [0, 1, 0]) }))
const thrown = release(path, 65)
assert(speed(thrown) > 1.9 && speed(thrown) < 2.1 && Math.abs(thrown[0] * thrown[3] + thrown[1] * thrown[4]) < 1e-9)
assert(speed(release(path.map((q) => ({ ...q, time: q.time / 20 })), 4)) <= 6)
assert.equal(speed(release(path, 300)), 0)
assert.equal(speed(release(path.slice(0, 1), 0)), 0)
console.log("grab and throw stay on the sphere")
