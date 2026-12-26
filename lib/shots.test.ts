// Run with: node lib/shots.test.ts
import assert from "node:assert"
import { middle, SHOTS, take } from "./shots.ts"

const N = 750 * SHOTS
// The fastest step of a 90 degree whip, the longest one allowed: 1.875 is the peak speed of the ease.
const WHIP_STEPS = (N * 0.7) / (SHOTS + (SHOTS - 1) * 0.7)
const MAX_TURN = (90 * 1.875) / WHIP_STEPS
let last = take(0).pose
for (let k = 1; k <= N; k++) {
  const { pose } = take(k / N)
  assert(Math.abs(pose.az - last.az) < MAX_TURN, `azimuth jumps at ${k / N}`)
  assert(Math.abs(pose.dist - last.dist) < 0.12, `distance jumps at ${k / N}`)
  assert(Math.abs(pose.dist * pose.tall - last.dist * last.tall) < 0.12, `distance jumps on a phone at ${k / N}`)
  assert(Math.hypot(...pose.at.map((x, i) => x - last.at[i])) < 0.12, `target jumps at ${k / N}`)
  last = pose
}
for (let i = 0; i < SHOTS; i++) assert.equal(take(middle(i)).shot, i)
console.log("camera path is continuous over", SHOTS, "shots")
