// Draws a CAD model the way a technical drawing does: white faces, thin black lines on
// sharp edges and silhouettes only, hatching where the cutting plane goes through.
import * as THREE from "three"

type Slice = [offset: number, length: number]
type PartHead = {
  name: string; kind: string; added?: boolean; wide: boolean
  p: Slice; t: Slice; sharp: Slice; smooth: Slice; value?: Slice
}
type Head = {
  lo: [number, number, number]; size: number; parts: PartHead[]
  lines?: { fast: number; pace?: number; p: Slice; v: Slice; at: Slice }
}

export type Part = {
  name: string; kind: string; added: boolean
  /** Holds the faces and lines. Its position is the part's offset, in model units. */
  group: THREE.Group
  /** Centre of the part when assembled, in model units. */
  centre: THREE.Vector3
  points: Uint16Array; triangles: Uint16Array | Uint32Array
  minY: number; maxY: number
  /** Shafts, keys, balls and screws stay whole in a section, as the drawing rules ask. */
  whole: boolean
}

export type Machine = {
  root: THREE.Group; parts: Part[]; lo: THREE.Vector3; size: number
  uniforms: { uJet: { value: number }; uCut: { value: number }; uGain: { value: number } }
  streams?: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>
}

export const shared = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uPixel: { value: 1 } }

const JET = /* glsl */ `
vec3 jet(float x) {
  return clamp(vec3(1.5) - abs(4.0 * clamp(x, 0.0, 1.0) - vec3(3.0, 2.0, 1.0)), 0.0, 1.0);
}`

const FACE_VERTEX = /* glsl */ `
attribute float value;
varying float vValue; varying vec3 vWorld;
void main() {
  vValue = value;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const FACE_FRAGMENT = /* glsl */ `
uniform float uJet, uCut, uHatch, uPixel, uGain;
varying float vValue; varying vec3 vWorld;
${JET}
void main() {
  if (vWorld.y < uCut) discard;
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float light = 0.72 + 0.28 * abs(dot(n, normalize(vec3(-0.35, -0.6, 0.75))));
  vec3 colour = mix(vec3(1.0), jet(vValue * uGain) * light, uJet);
  if (!gl_FrontFacing && uCut > -50.0) {
    float side = uHatch > 0.0 ? 1.0 : -1.0;
    float d = mod(gl_FragCoord.x + side * gl_FragCoord.y, abs(uHatch) * uPixel);
    colour = vec3(mix(0.35, 1.0, smoothstep(0.5, 1.3, abs(d - 1.0) / uPixel)));
  }
  gl_FragColor = vec4(colour, 1.0);
}`

// Every line is a quad facing the screen, so its width is set in pixels.
const LINE_VERTEX = /* glsl */ `
attribute vec3 a, b;
#ifdef SMOOTH
attribute vec3 c, d;
#endif
uniform vec2 uRes; uniform float uWidth, uPixel;
varying float vY;
void main() {
  mat4 m = projectionMatrix * modelViewMatrix;
  vec4 pa = m * vec4(a, 1.0), pb = m * vec4(b, 1.0);
  vec2 sa = pa.xy / pa.w * uRes, sb = pb.xy / pb.w * uRes;
  vec2 along = sb - sa;
  float len = length(along);
  vec2 dir = len > 1e-4 ? along / len : vec2(1.0, 0.0);
#ifdef SMOOTH
  vec4 pc = m * vec4(c, 1.0), pd = m * vec4(d, 1.0);
  vec2 u = pc.xy / pc.w * uRes - sa, v = pd.xy / pd.w * uRes - sa;
  if ((dir.x * u.y - dir.y * u.x) * (dir.x * v.y - dir.y * v.x) <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
#endif
  vec4 p = position.x < 0.5 ? pa : pb;
  p.xy += (vec2(-dir.y, dir.x) * position.y + dir * (position.x - 0.5)) * uWidth * uPixel / uRes * p.w;
  p.z -= 0.00025 * p.w;
  vY = (modelMatrix * vec4(position.x < 0.5 ? a : b, 1.0)).y;
  gl_Position = p;
}`

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uInk; uniform float uCut;
varying float vY;
void main() {
  if (vY < uCut) discard;
  gl_FragColor = vec4(uInk, 1.0);
}`

const STREAM_VERTEX = /* glsl */ `
attribute vec3 a, b; attribute vec4 data;
uniform vec2 uRes; uniform float uPixel, uWidth;
varying float vWhen, vSpeed, vSeed;
void main() {
  vec4 pa = projectionMatrix * modelViewMatrix * vec4(a, 1.0), pb = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
  if (pa.w < 0.1 || pb.w < 0.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 dir = normalize(pb.xy / pb.w * uRes - pa.xy / pa.w * uRes + vec2(1e-5, 0.0));
  vec4 p = position.x < 0.5 ? pa : pb;
  vWhen = position.x < 0.5 ? data.x : data.y;
  vSpeed = data.z; vSeed = data.w;
  p.xy += vec2(-dir.y, dir.x) * position.y * uWidth * uPixel / uRes * p.w;
  gl_Position = p;
}`

const STREAM_FRAGMENT = /* glsl */ `
uniform float uTime, uAir, uJet;
varying float vWhen, vSpeed, vSeed;
${JET}
void main() {
  float tail = fract(uTime * 0.32 - vWhen + vSeed);
  float pulse = pow(1.0 - tail, 5.0);
  float alpha = uAir * (0.16 + 0.84 * pulse);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.1), jet(vSpeed) * 0.92, uJet), alpha);
}`

const QUAD = new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)
const QUAD_INDEX = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1)

function lineGeometry(points: Uint16Array, index: ArrayLike<number>, per: 2 | 4) {
  const flat = new Uint16Array(index.length * 4)
  for (let i = 0; i < index.length; i++) for (let k = 0; k < 3; k++) flat[i * 4 + k] = points[index[i] * 3 + k]
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute("position", QUAD)
  g.setIndex(QUAD_INDEX)
  const buffer = new THREE.InstancedInterleavedBuffer(flat, per * 4)
  "abcd".slice(0, per).split("").forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buffer, 3, i * 4, true)))
  g.instanceCount = index.length / per
  return g
}

export const INK = new THREE.Color("#111111")
export const RED = new THREE.Color("#d62728")
const COPPER = new THREE.Color("#a8a8a8")

const STAYS_WHOLE = /^(arbre|clavette|vis|goupille|chaine|anneau)|billes/

export async function loadMachine(url: string, signal: AbortSignal): Promise<Machine> {
  const response = await fetch(url, { signal })
  if (!response.ok || !response.body) throw new Error(`${url} answered ${response.status}`)
  const buffer = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
  const length = new DataView(buffer).getUint32(0, true)
  const head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)))
  const base = 4 + length
  const u16 = ([o, n]: Slice) => new Uint16Array(buffer, base + o, n)
  const u8 = ([o, n]: Slice) => new Uint8Array(buffer, base + o, n)

  const uniforms = { uJet: { value: 0 }, uCut: { value: -100 }, uGain: { value: 1 } }
  const never = { value: -100 }
  const root = new THREE.Group()
  const lo = new THREE.Vector3(...head.lo)
  const line = (ink: THREE.Color, width: number, smooth: boolean, whole: boolean) => new THREE.ShaderMaterial({
    vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, side: THREE.DoubleSide, defines: smooth ? { SMOOTH: 1 } : {},
    uniforms: { uInk: { value: ink }, uWidth: { value: width }, uCut: whole ? never : uniforms.uCut, uRes: shared.uRes, uPixel: shared.uPixel },
  })

  const parts = head.parts.map((q, i): Part => {
    const points = u16(q.p)
    const index = (s: Slice) => (q.wide ? new Uint32Array(buffer, base + s[0], s[1]) : u16(s))
    const triangles = index(q.t), added = Boolean(q.added), whole = STAYS_WHOLE.test(q.name)
    const vertices = points.length / 3

    const padded = new Uint16Array(vertices * 4)
    const min = [65535, 65535, 65535], max = [0, 0, 0]
    for (let v = 0; v < vertices; v++) for (let k = 0; k < 3; k++) {
      const x = (padded[v * 4 + k] = points[v * 3 + k])
      if (x < min[k]) min[k] = x
      if (x > max[k]) max[k] = x
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(padded, 4), 3, 0, true))
    g.setAttribute("value", new THREE.BufferAttribute(q.value ? u8(q.value) : new Uint8Array(vertices), 1, true))
    g.setIndex(new THREE.BufferAttribute(triangles, 1))

    const faces = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: FACE_VERTEX, fragmentShader: FACE_FRAGMENT, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      uniforms: { uJet: q.value ? uniforms.uJet : { value: 0 }, uGain: uniforms.uGain, uCut: whole ? never : uniforms.uCut, uHatch: { value: (i % 2 ? 1 : -1) * (7 + (i % 3) * 2) }, uPixel: shared.uPixel },
    }))
    const ink = added ? RED : q.kind === "copper" ? COPPER : INK, group = new THREE.Group()
    const meshes = [
      faces,
      new THREE.Mesh(lineGeometry(points, index(q.sharp), 2), line(ink, q.kind === "car" ? 0.8 : 0.95, false, whole)),
      new THREE.Mesh(lineGeometry(points, index(q.smooth), 4), line(ink, 1.25, true, whole)),
    ]
    for (const m of meshes) {
      m.frustumCulled = false
      m.scale.setScalar(head.size)
      m.position.copy(lo)
      group.add(m)
    }
    root.add(group)
    const unit = (x: number[]) => new THREE.Vector3(...(x as [number, number, number])).multiplyScalar(head.size / 65535).add(lo)
    const [low, high] = [unit(min), unit(max)]
    return { name: q.name, kind: q.kind, added, group, centre: low.clone().add(high).multiplyScalar(0.5), points, triangles, minY: low.y, maxY: high.y, whole }
  })

  const machine: Machine = { root, parts, lo, size: head.size, uniforms }
  if (head.lines) {
    const p = new Int16Array(buffer, base + head.lines.p[0], head.lines.p[1])
    machine.streams = streams(p, u8(head.lines.v), new Uint32Array(buffer, base + head.lines.at[0], head.lines.at[1]), head.lines.pace, head.size, uniforms.uJet)
    machine.streams.position.copy(lo)
    root.add(machine.streams)
  }
  return machine
}

/** Streamlines whose pulses travel at the simulated local speed, or at a steady pace when the file gives one. */
function streams(p: Int16Array, v: Uint8Array, at: Uint32Array, pace: number | undefined, size: number, uJet: { value: number }) {
  const count = v.length - (at.length - 1), ab = new Float32Array(count * 6), data = new Float32Array(count * 4)
  const metres = size / 8000
  let n = 0
  for (let l = 0; l + 1 < at.length; l++) {
    let when = 0
    const seed = (l * 0.618034) % 1
    for (let i = at[l]; i + 1 < at[l + 1]; i++) {
      for (let k = 0; k < 3; k++) { ab[n * 6 + k] = p[i * 3 + k] * metres; ab[n * 6 + 3 + k] = p[i * 3 + 3 + k] * metres }
      const step = Math.hypot(ab[n * 6 + 3] - ab[n * 6], ab[n * 6 + 4] - ab[n * 6 + 1], ab[n * 6 + 5] - ab[n * 6 + 2])
      const speed = Math.max(0.12, v[i] / 255)
      const next = when + step / (pace ?? speed * 7)
      data.set([when, next, v[i] / 255, seed], n * 4)
      when = next
      n++
    }
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute("position", QUAD)
  g.setIndex(QUAD_INDEX)
  const buffer = new THREE.InstancedInterleavedBuffer(ab, 6)
  g.setAttribute("a", new THREE.InterleavedBufferAttribute(buffer, 3, 0))
  g.setAttribute("b", new THREE.InterleavedBufferAttribute(buffer, 3, 3))
  g.setAttribute("data", new THREE.InstancedBufferAttribute(data, 4))
  g.instanceCount = n
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    vertexShader: STREAM_VERTEX, fragmentShader: STREAM_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uRes: shared.uRes, uPixel: shared.uPixel, uTime: shared.uTime, uAir: { value: 0 }, uJet, uWidth: { value: 1.15 } },
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

const TRACE_FRAGMENT = /* glsl */ `
uniform float uNow, uLife, uJet;
varying float vWhen, vSpeed;
${JET}
void main() {
  float left = 1.0 - (uNow - vWhen) / uLife;
  if (left <= 0.0) discard;
  gl_FragColor = vec4(mix(vec3(0.1), jet(vSpeed) * 0.92, uJet), mix(0.45, 1.0, uJet) * min(1.0, left * 1.6));
}`

/** The path behind a moving point, which fades after `life` seconds. Coloured by speed, or plain ink. */
export class Trace {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>
  private next = 0
  private last?: [number, number, number, number]

  constructor(private capacity: number, life: number, width: number, coloured: boolean) {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute("position", QUAD)
    g.setIndex(QUAD_INDEX)
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * 10), 10).setUsage(THREE.DynamicDrawUsage)
    g.setAttribute("a", new THREE.InterleavedBufferAttribute(b, 3, 0))
    g.setAttribute("b", new THREE.InterleavedBufferAttribute(b, 3, 3))
    g.setAttribute("data", new THREE.InterleavedBufferAttribute(b, 4, 6))
    g.instanceCount = 0
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: STREAM_VERTEX, fragmentShader: TRACE_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uRes: shared.uRes, uPixel: shared.uPixel, uWidth: { value: width }, uNow: { value: 0 }, uLife: { value: life }, uJet: { value: coloured ? 1 : 0 } },
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
  }

  clear() {
    this.next = 0
    this.last = undefined
    this.mesh.geometry.instanceCount = 0
  }

  push(x: number, y: number, z: number, speed: number, now: number) {
    if (this.last) {
      const { data } = this.mesh.geometry.getAttribute("a") as THREE.InterleavedBufferAttribute
      const [px, py, pz, before] = this.last
      data.array.set([px, py, pz, x, y, z, before, now, speed, 0], (this.next++ % this.capacity) * 10)
      data.needsUpdate = true
      this.mesh.geometry.instanceCount = Math.min(this.next, this.capacity)
    }
    this.last = [x, y, z, now]
    this.mesh.material.uniforms.uNow.value = now
  }
}

/** The outline the cutting plane leaves on every part it goes through. */
export class SectionOutline {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>[]
  private last = NaN
  private readonly capacity = 14000

  constructor(private machine: Machine) {
    this.mesh = [INK, RED].map((ink) => {
      const g = new THREE.InstancedBufferGeometry()
      g.setAttribute("position", QUAD)
      g.setIndex(QUAD_INDEX)
      const b = new THREE.InstancedInterleavedBuffer(new Float32Array(this.capacity * 6), 6).setUsage(THREE.DynamicDrawUsage)
      g.setAttribute("a", new THREE.InterleavedBufferAttribute(b, 3, 0))
      g.setAttribute("b", new THREE.InterleavedBufferAttribute(b, 3, 3))
      g.instanceCount = 0
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, side: THREE.DoubleSide,
        uniforms: { uInk: { value: ink }, uWidth: { value: 1.5 }, uCut: { value: -100 }, uRes: shared.uRes, uPixel: shared.uPixel },
      }))
      m.frustumCulled = false
      return m
    })
  }

  /** `y` is the cutting plane in model units. `moved` says the parts have shifted since. */
  update(y: number, moved: boolean) {
    if (y === this.last && !moved) return
    this.last = y
    const { lo, size, parts } = this.machine, unit = size / 65535
    const counts = [0, 0]
    const out = this.mesh.map((m) => (m.geometry.getAttribute("a") as THREE.InterleavedBufferAttribute).data)
    for (const part of parts) {
      if (part.whole || y <= part.minY || y >= part.maxY) continue
      const which = part.added ? 1 : 0, array = out[which].array as Float32Array
      const { points: p, triangles: t } = part, o = part.group.position
      const level = (y - lo.y) / unit
      for (let k = 0; k < t.length && counts[which] < this.capacity; k += 3) {
        const ys = [p[t[k] * 3 + 1] - level, p[t[k + 1] * 3 + 1] - level, p[t[k + 2] * 3 + 1] - level]
        if ((ys[0] < 0) === (ys[1] < 0) && (ys[1] < 0) === (ys[2] < 0)) continue
        let w = counts[which] * 6
        for (let e = 0; e < 3; e++) {
          const f = (e + 1) % 3
          if ((ys[e] < 0) === (ys[f] < 0)) continue
          const u = ys[e] / (ys[e] - ys[f]), i = t[k + e] * 3, j = t[k + f] * 3
          array[w++] = (p[i] + (p[j] - p[i]) * u) * unit + lo.x + o.x
          array[w++] = y
          array[w++] = (p[i + 2] + (p[j + 2] - p[i + 2]) * u) * unit + lo.z + o.z
        }
        counts[which]++
      }
    }
    this.mesh.forEach((m, i) => { m.geometry.instanceCount = counts[i]; out[i].needsUpdate = true })
  }
}

/** Blueprint grid that fades out, with a soft shadow under the machine. */
export function floor(halfX: number, halfY: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uHalf: { value: new THREE.Vector2(halfX, halfY) }, uShadow: { value: 1 }, uAt: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform vec2 uHalf, uAt; uniform float uShadow; varying vec2 vP;
      float grid(float step) { vec2 g = abs(fract(vP / step - 0.5) - 0.5) / fwidth(vP / step); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main() {
        float fade = 1.0 - smoothstep(2.5, 8.5, length(vP));
        float line = max(grid(0.5) * 0.13, grid(2.5) * 0.26) * fade;
        vec2 q = max(abs(vP - uAt) - uHalf, 0.0);
        float shadow = uShadow * 0.2 * (1.0 - smoothstep(-0.1, 0.75, length(q)));
        gl_FragColor = vec4(vec3(0.07), max(line, shadow));
      }`,
  }))
  m.renderOrder = -1
  return m
}
