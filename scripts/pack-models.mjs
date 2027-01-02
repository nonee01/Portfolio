// Packs the CAD and CFD data into public/models/*.bin.gz: quantised vertices, triangles,
// and the two kinds of line a technical drawing shows, sharp edges and silhouettes.
// Usage: node scripts/pack-models.mjs <station dir> <gear motor 3D dir> <f1 demo data dir> <pendulum.json> <quadrant.json>
// The last two come from scripts/export-pendulum.py and export-quadrant.py. Write - for a model to leave as it is.
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { join } from "node:path"
import { MeshoptSimplifier as simplifier } from "meshoptimizer"

const [station, gear, f1, pendulum, quadrant] = process.argv.slice(2)
if (!quadrant) throw new Error("usage: pack-models.mjs <station> <gear> <f1> <pendulum.json> <quadrant.json>, - to skip one")
await simplifier.ready

function readStl(file) {
  const b = readFileSync(file)
  const n = b.readUInt32LE(80)
  if (b.length !== 84 + 50 * n) throw new Error(`${file} is not a binary STL`)
  const p = new Float32Array(n * 9)
  for (let t = 0; t < n; t++) for (let k = 0; k < 9; k++) p[t * 9 + k] = b.readFloatLE(84 + t * 50 + 12 + k * 4)
  return p
}

/** Merges vertices that share a position, and drops triangles that collapse. */
function weld(positions, triangles, step, extra) {
  const seen = new Map(), out = [], kept = [], map = new Uint32Array(positions.length / 3)
  for (let i = 0; i < map.length; i++) {
    const key = [0, 1, 2].map((k) => Math.round(positions[i * 3 + k] / step)).join()
    let j = seen.get(key)
    if (j === undefined) {
      seen.set(key, (j = out.length / 3))
      out.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2])
      if (extra) kept.push(extra[i])
    }
    map[i] = j
  }
  const tri = []
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [map[triangles[t]], map[triangles[t + 1]], map[triangles[t + 2]]]
    if (a !== b && b !== c && c !== a) tri.push(a, b, c)
  }
  return { p: Float32Array.from(out), t: Uint32Array.from(tri), extra: Float32Array.from(kept) }
}

/** Simplifies within an absolute error, then drops the vertices nothing uses any more. */
function simplify(m, error, target = 0) {
  const [idx] = simplifier.simplify(m.t, m.p, 3, Math.ceil(target / 3) * 3, error, ["ErrorAbsolute"])
  const map = new Map(), p = [], extra = []
  const t = idx.map((i) => {
    if (!map.has(i)) {
      map.set(i, p.length / 3)
      p.push(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2])
      if (m.extra.length) extra.push(m.extra[i])
    }
    return map.get(i)
  })
  return { p: Float32Array.from(p), t, extra: Float32Array.from(extra) }
}

/** Sharp or open edges, and the smooth ones to draw only where the surface turns away. */
function edges({ p, t }, angle) {
  const normal = (k) => {
    const [a, b, c] = [t[k] * 3, t[k + 1] * 3, t[k + 2] * 3]
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]]
    const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const l = Math.hypot(...n) || 1
    return n.map((x) => x / l)
  }
  const found = new Map()
  for (let k = 0; k < t.length; k += 3) {
    const n = normal(k)
    for (let e = 0; e < 3; e++) {
      const [a, b, c] = [t[k + e], t[k + ((e + 1) % 3)], t[k + ((e + 2) % 3)]]
      const key = Math.min(a, b) + "," + Math.max(a, b)
      const other = found.get(key)
      if (other) other.sides.push({ n, c })
      else found.set(key, { a, b, sides: [{ n, c }] })
    }
  }
  const limit = Math.cos((angle * Math.PI) / 180), sharp = [], smooth = []
  for (const { a, b, sides } of found.values()) {
    const dot = sides.length === 2 ? sides[0].n.reduce((s, x, i) => s + x * sides[1].n[i], 0) : -1
    if (sides.length === 1 || (sides.length === 2 && dot < limit)) sharp.push(a, b)
    else if (sides.length === 2 && dot < 0.99995) smooth.push(a, b, sides[0].c, sides[1].c)
  }
  return { sharp, smooth }
}

function write(name, parts, extra = {}) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (const { mesh } of parts) mesh.p.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x) })
  const size = Math.max(...hi.map((h, i) => h - lo[i])), chunks = []
  let offset = 0
  const put = (array) => {
    const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    const pad = Buffer.alloc((4 - (b.length % 4)) % 4), at = offset
    chunks.push(b, pad); offset += b.length + pad.length
    return [at, array.length]
  }
  const head = { lo, size, ...extra.head, parts: [] }
  for (const { mesh, angle = 32, ...meta } of parts) {
    const wide = mesh.p.length / 3 > 65535, Index = wide ? Uint32Array : Uint16Array
    const { sharp, smooth } = mesh.sharp ? { sharp: mesh.sharp, smooth: [] } : edges(mesh, angle)
    head.parts.push({
      ...meta, wide,
      p: put(Uint16Array.from(mesh.p, (x, i) => Math.round(((x - lo[i % 3]) / size) * 65535))),
      t: put(Index.from(mesh.t)), sharp: put(Index.from(sharp)), smooth: put(Index.from(smooth)),
      ...(mesh.extra.length && { value: put(Uint8Array.from(mesh.extra, (x) => Math.round(Math.min(1, Math.max(0, x)) * 255))) }),
    })
  }
  if (extra.lines) head.lines = extra.lines(put, lo, size)
  let json = Buffer.from(JSON.stringify(head))
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)])
  const len = Buffer.alloc(4); len.writeUInt32LE(json.length)
  const gz = gzipSync(Buffer.concat([len, json, ...chunks]), { level: 9 })
  writeFileSync(`public/models/${name}.bin.gz`, gz)
  const total = (k) => head.parts.reduce((s, q) => s + q[k][1], 0)
  console.log(name, head.parts.length, "parts", total("t") / 3, "tris", total("sharp") / 2, "sharp", total("smooth") / 4, "smooth", (gz.length / 1024).toFixed(0), "KB")
}

const soup = (p) => weld(p, Uint32Array.from({ length: p.length / 3 }, (_, i) => i), 1e-3)

// 1. The weld inspection station, part by part.
if (station !== "-") {
const assembly = JSON.parse(readFileSync(join(station, "assembly.json"), "utf8"))
write("station", assembly.parts.filter((q) => q.in_assembly).flatMap((q) =>
  q.meshes.map((f) => ({ name: f.replace(".stl", ""), kind: q.colour, added: q.name === "eprouvette", mesh: simplify(soup(readStl(join(station, "mesh", f))), 0.05) }))))
}

// The gear motor is exported lying down. Stand it the way its assembly drawing shows it, motor hanging.
const upright = (p) => p.map((_, i) => (i % 3 === 0 ? -p[i + 2] : i % 3 === 1 ? p[i] : p[i - 2]))

// 2. The brake gear motor. `added` marks the parts the study designed. They are drawn in red.
if (gear !== "-") {
const pieces = JSON.parse(readFileSync(join(gear, "export/pieces.json"), "utf8"))
write("gear-motor", Object.entries(pieces).filter(([n]) => existsSync(join(gear, `export/complet/${n}.stl`))).map(([name, q]) => ({
  name, kind: q.categorie, added: q.ajoutee, mesh: simplify(soup(upright(readStl(join(gear, `export/complet/${name}.stl`)))), 0.12),
})))
}

// 3. The Ferrari, with the pressure coefficient on its skin, and the streamlines around it.
if (f1 !== "-") {
const raw = (f, T) => { const b = readFileSync(join(f1, f)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const cp = raw("ferrari_sf23_openfoam_cp.bin", Float32Array)
const car = simplify(weld(raw("ferrari_sf23_positions.bin", Float32Array), raw("ferrari_sf23_triangles.bin", Uint32Array), 2e-4, cp.map((x) => (x + 1.5) / 2.5)), 0.004, 210000)
const line = raw("ferrari_sf23_openfoam_lignes.bin", Float32Array), speed = raw("ferrari_sf23_openfoam_lignes_vitesse.bin", Float32Array)
const start = raw("ferrari_sf23_openfoam_lignes_debut.bin", Int32Array)
write("car", [{ name: "car", kind: "car", angle: 48, mesh: car }], {
  head: { cp: [-1.5, 1] },
  lines: (put, lo, size) => {
    const p = [], v = [], at = [0], fast = speed.reduce((m, x) => Math.max(m, x), 0)
    for (let i = 0; i + 1 < start.length; i++) {
      for (let k = start[i]; k < start[i + 1]; k += 2) {
        for (let a = 0; a < 3; a++) p.push(Math.round(((line[k * 3 + a] - lo[a]) / size) * 8000))
        v.push(Math.round((speed[k] / fast) * 255))
      }
      at.push(v.length)
    }
    return { fast, p: put(Int16Array.from(p, (x) => Math.max(-32768, Math.min(32767, x)))), v: put(Uint8Array.from(v)), at: put(Uint32Array.from(at)) }
  },
})
}

// 4. The spherical pendulum. Its value is r / L, which the page multiplies by the speed of the mass.
if (pendulum !== "-") write("pendulum", JSON.parse(readFileSync(pendulum, "utf8")).map(({ name, p, t, value }) => ({ name, kind: "pendulum", angle: 50, mesh: weld(p, t, 1e-3, value) })))

// 5. The four-quadrant chopper on its bench. The lines are the current loop, coloured by average voltage.
if (quadrant !== "-") {
  const { parts, lines } = JSON.parse(readFileSync(quadrant, "utf8"))
  write("quadrant", parts.map(({ name, p, t, sharp }) => ({ name, kind: sharp ? "copper" : "bench", mesh: sharp ? { p, t, sharp, extra: [] } : simplify(weld(p, t, 1e-3), name === "board" ? 0.06 : 0.04) })), {
    lines: (put, lo, size) => {
      const p = [], v = [], at = [0]
      for (const line of lines) {
        for (const q of line) { for (let a = 0; a < 3; a++) p.push(Math.round(((q[a] - lo[a]) / size) * 8000)); v.push(Math.round(q[3] * 255)) }
        at.push(v.length)
      }
      // pace: millimetres between two pulses, the same everywhere since the current is the same everywhere
      return { fast: 1, pace: 130, p: put(Int16Array.from(p)), v: put(Uint8Array.from(v)), at: put(Uint32Array.from(at)) }
    },
  })
}
