"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import * as THREE from "three"
import { site, type Content } from "@/lib/content"
import { useContent } from "@/lib/language"
import { floor, loadMachine, SectionOutline, shared, Trace, type Machine } from "@/lib/machine"
import { fastest, hold, release, start, step, type State } from "@/lib/pendulum"
import { ease, GEAR, middle, PENDULUM, QUADRANT, SHOTS, STATION, take } from "@/lib/shots"

type Name = keyof Content["stage"]["titles"]
type Shot = { machine: Name; formula?: keyof Content["stage"]["formulas"]; film?: string }

/** One entry per shot, worded in lib/content. The first is the name plate, which has its own layout. */
const shots: (Shot | null)[] = [
  null,
  { machine: "car", formula: "cp", film: "/f1-monza.mp4" },
  { machine: "station", film: "/spotweld-aoi.mp4" },
  { machine: "station" },
  { machine: "station", formula: "nugget" },
  { machine: "gear" },
  { machine: "gear" },
  { machine: "gear", formula: "key" },
  { machine: "quadrant" },
  ...Array<Shot>(5).fill({ machine: "quadrant" }),
  { machine: "quadrant", formula: "ripple" },
  { machine: "pendulum", formula: "pendulum", film: "/pendule-simple-tour.mp4" },
  { machine: "pendulum" },
]

const CURRENT_SHOT = shots.findIndex((s) => s?.machine === "quadrant") + 1
const PENDULUM_SHOT = shots.findIndex((s) => s?.machine === "pendulum")

/** `at` points at a spot of the machine, in model units, for what is not a part of its own. */
type Label = { machine: Name; part: keyof Content["stage"]["parts"]; shots: number[]; at?: [number, number, number] }
const labels: Label[] = [
  { machine: "station", part: "microscope", shots: [3] },
  { machine: "station", part: "couronne_led", shots: [3] },
  { machine: "station", part: "plateau_berceau_g", shots: [3] },
  { machine: "station", part: "boitier_arduino", shots: [3] },
  { machine: "station", part: "bac_nok_d", shots: [3, 4] },
  { machine: "gear", part: "arbre_7", shots: [7] },
  { machine: "gear", part: "arbre_12", shots: [7] },
  { machine: "gear", part: "roue_10", shots: [7] },
  { machine: "gear", part: "roue_4", shots: [7] },
  { machine: "gear", part: "boitier_arbre_7", shots: [7] },
  { machine: "quadrant", part: "motor_re_40", shots: [8] },
  { machine: "quadrant", part: "flywheel", shots: [8] },
  { machine: "quadrant", part: "fuse", shots: [9], at: [-22, 105, 20] },
  { machine: "quadrant", part: "diode", shots: [9], at: [-21, 113, 27] },
  { machine: "quadrant", part: "capacitors", shots: [9], at: [-13, 90, 30] },
  { machine: "quadrant", part: "q1", shots: [10], at: [15, 113, 24] },
  { machine: "quadrant", part: "u1", shots: [10], at: [40, 98.5, 13.5] },
  { machine: "quadrant", part: "motor_re_40", shots: [11] },
  { machine: "quadrant", part: "flywheel", shots: [11] },
  { machine: "quadrant", part: "shunt", shots: [12], at: [80, 103, 13] },
  { machine: "quadrant", part: "q4", shots: [12], at: [66, 113, 24] },
  { machine: "quadrant", part: "q5", shots: [13], at: [-4, 113, 24] },
  { machine: "quadrant", part: "resistor", shots: [13], at: [-27, 76, 20] },
  { machine: "quadrant", part: "u4", shots: [13], at: [21, 73, 13.5] },
  { machine: "pendulum", part: "mass", shots: [15, 16] },
]

/** Where each part goes along its shaft, from the exploded view of the report, in millimetres. */
const spread: [prefix: string, radial: number, axial: number][] = [
  ["arbre_7", 70, 0], ["roulement_B", 70, 22], ["entretoise_AB", 70, 46], ["roulement_A", 70, 70], ["entretoise_haute", 70, 98],
  ["clavette_L1", 104, 112], ["roue_4", 70, 140], ["rondelle_arbre_7", 70, 190], ["vis_arbre_7", 70, 222], ["boitier_arbre_7", 70, -78],
  ["vis_boitier", 70, -125], ["arbre_12", -95, 0], ["clavette_L3", -135, 40], ["roue_10", -95, 72], ["entretoise_C", -95, 112],
  ["roulement_C", -95, 140], ["anneau_C", -95, 168], ["joint_levre", -95, -38], ["roulement_D", -95, -68], ["anneau_D", -95, -94],
  ["accouplement_moyeu_1", -95, -128], ["accouplement_etoile", -95, -152], ["accouplement_moyeu_2", -95, -176],
]

const TIPS = /berceau|butee|chariot_x|doigt|support_moteur|fin_de_course|machoire|nema17_[xy]|vis_t8_[xy]|accouplement|ecrou|pignon|aimant|palonnier|axe_8mm|capteur|eprouvette/
// What turns with the motor, about a shaft 55 mm above the base plate.
const TURNS = /^(motor_shaft|coupling|shaft|flywheel|spacer_)/, AXIS = 55
const STATION_SCALE = 7 / 1000, GEAR_SCALE = 8 / 1000, QUADRANT_SCALE = 24 / 1000, PENDULUM_SCALE = 2.2 / 1000

function Typed({ text, still }: { text: string; still: boolean }) {
  const [n, setN] = useState(still ? text.length : 0)
  useEffect(() => {
    if (still) return setN(text.length)
    setN(0)
    const id = setInterval(() => setN((k) => (k >= text.length ? (clearInterval(id), k) : k + 1)), 33)
    return () => clearInterval(id)
  }, [text, still])
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, n)}</span>
    </>
  )
}

export function Stage() {
  const { lang, stage } = useContent()
  const track = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const tags = useRef<(HTMLSpanElement | null)[]>([])
  const [shot, setShot] = useState(0)
  const [broken, setBroken] = useState(false)
  const [life, setLife] = useState(0)
  const [loaded, setLoaded] = useState<string[]>([])
  const [still, setStill] = useState(false)
  const [top, setTop] = useState(() => fastest(start()))

  useEffect(() => {
    const el = canvas.current, section = track.current
    if (!el || !section) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setStill(calm)

    // Phones and graphics drivers sometimes take the drawing context away, and the canvas stays blank for good.
    // Show the picture, and build the scene again as soon as the browser gives a new context.
    // Chromium can refuse one for two minutes after a crash, so the tries go on for about four.
    let retry = 0
    const again = (tries = 0) => {
      retry = window.setTimeout(() => {
        if (document.createElement("canvas").getContext("webgl2")) {
          setLoaded([])
          setBroken(false)
          setLife((n) => n + 1)
        } else if (tries < 8) {
          setBroken(true)
          again(tries + 1)
        }
      }, 500 * 2 ** tries)
    }

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "high-performance" })
    } catch {
      setBroken(true)
      again()
      return () => clearTimeout(retry)
    }
    const lost = () => { cancelAnimationFrame(frame); again() }
    el.addEventListener("webglcontextlost", lost)
    const stop = new AbortController()
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 90)
    camera.up.set(0, 0, 1)

    let car: Machine | undefined, weld: Machine | undefined, motor: Machine | undefined, bench: Machine | undefined, outline: SectionOutline | undefined
    const cradle = new THREE.Group()
    let specimen: THREE.Group | undefined
    const burst: { group: THREE.Group; by: THREE.Vector3 }[] = []
    const shafts: { group: THREE.Group; by: THREE.Vector3; stays: boolean }[] = []
    const pinned: { label: Label; group: THREE.Object3D; centre: THREE.Vector3 }[] = []
    const pin = (machine: Machine, which: Label["machine"]) => {
      for (const label of labels) {
        if (label.machine === which && label.at) pinned.push({ label, group: machine.root, centre: new THREE.Vector3(...label.at) })
        const part = label.machine === which && machine.parts.find((q) => q.name === label.part)
        if (part) pinned.push({ label, group: part.group, centre: part.centre })
      }
    }

    const grounds = [floor(2.6, 0.8), floor(2.0, 1.1), floor(1.9, 0.7), floor(0.02, 0.02), floor(2.9, 2.5)]
    ;[0, STATION, GEAR, PENDULUM, QUADRANT].forEach((x, i) => { grounds[i].position.x = x; scene.add(grounds[i]) })

    const failed = (e: unknown) => { if (!stop.signal.aborted) { console.error(e); setBroken(true) } }

    loadMachine("/models/car.bin.gz", stop.signal).then((m) => {
      car = m
      m.root.position.x = -2.77
      scene.add(m.root)
      born = performance.now()
      setLoaded((l) => [...l, "car"])
    }).catch(failed)

    loadMachine("/models/station.bin.gz", stop.signal).then((m) => {
      weld = m
      m.root.scale.setScalar(STATION_SCALE)
      m.root.position.x = STATION - 35 * STATION_SCALE
      // The cradle turns about its axle, 170 mm above the bench.
      cradle.position.set(0, 0, 170)
      m.root.add(cradle)
      const middleOf = new THREE.Vector3(35, 0, 190)
      for (const part of m.parts) {
        const by = part.centre.clone().sub(middleOf)
        by.set(by.x * 1.25, by.y * 1.5, by.z * 0.7 + 70)
        if (/^bac_|^boitier|^couvercle/.test(part.name)) by.z = 0
        if (/^profil_(rail|traverse)/.test(part.name)) by.set(by.x * 0.3, by.y * 0.5, 0)
        burst.push({ group: part.group, by })
        if (part.name === "eprouvette") specimen = part.group
        if (TIPS.test(part.name)) {
          const holder = new THREE.Group()
          holder.position.z = -170
          holder.add(part.group)
          cradle.add(holder)
        }
      }
      pin(m, "station")
      setLoaded((l) => [...l, "station"])
      scene.add(m.root)
    }).catch(failed)

    loadMachine("/models/gear-motor.bin.gz", stop.signal).then((m) => {
      motor = m
      m.root.scale.setScalar(GEAR_SCALE)
      m.root.position.set(GEAR + 173 * GEAR_SCALE, 0, 258 * GEAR_SCALE)
      for (const part of m.parts) {
        const line = spread.find(([p]) => part.name.startsWith(p))
        shafts.push({ group: part.group, stays: !line, by: line ? new THREE.Vector3(line[1], 0, line[2]) : new THREE.Vector3() })
      }
      outline = new SectionOutline(m)
      outline.mesh.forEach((x) => m.root.add(x))
      pin(m, "gear")
      setLoaded((l) => [...l, "gear"])
      scene.add(m.root)
    }).catch(failed)

    const rotor: THREE.Group[] = []
    loadMachine("/models/quadrant.bin.gz", stop.signal).then((m) => {
      bench = m
      m.root.scale.setScalar(QUADRANT_SCALE)
      m.root.position.set(QUADRANT, 0, 0).sub(new THREE.Vector3(27, 38, -12).multiplyScalar(QUADRANT_SCALE))
      for (const part of m.parts) {
        if (TURNS.test(part.name)) rotor.push(part.group)
        // The guard is clear, so only its lines are drawn.
        if (part.name === "guard") part.group.children[0].visible = false
      }
      if (m.streams) m.streams.material.uniforms.uWidth.value = 2
      pin(m, "quadrant")
      setLoaded((l) => [...l, "quadrant"])
      scene.add(m.root)
    }).catch(failed)

    // The pendulum runs in real time. It starts with enough past to show a full rosette on the floor.
    let swing: Machine | undefined, mass = start(), peak = fastest(mass), clock = 0, owed = 0
    const trail = new Trace(150, 2.4, 2.6, true), rosette = new Trace(1700, 28, 1.1, false)
    const hanging = new THREE.Vector3(0, 0, -1), arm = new THREE.Vector3()
    const tick = () => {
      for (let k = 0; k < 4; k++) mass = step(mass, 1 / 240)
      clock += 1 / 60
      const [x, y, z, vx, vy, vz] = mass, speed = Math.hypot(vx, vy, vz) / peak
      trail.push(x, y, z, speed, clock)
      rosette.push(x, y, -1.347, speed, clock)
    }
    loadMachine("/models/pendulum.bin.gz", stop.signal).then((m) => {
      swing = m
      for (let k = 0; k < 1700; k++) tick()
      m.root.scale.setScalar(PENDULUM_SCALE)
      m.root.position.set(PENDULUM, 0, 1350 * PENDULUM_SCALE)
      for (const t of [trail, rosette]) { t.mesh.scale.setScalar(1000); m.root.add(t.mesh) }
      pin(m, "pendulum")
      setLoaded((l) => [...l, "pendulum"])
      scene.add(m.root)
    }).catch(failed)

    // The visitor can also grab the mass, with a mouse or a finger, and throw it.
    const spot = { x: 0, y: 0, r: 0 }
    let grip: { id: number; path: { at: State; time: number }[] } | undefined, played = false
    const ray = new THREE.Raycaster(), cursor = new THREE.Vector2()
    const over = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      return spot.r > 0 && Math.hypot(e.clientX - box.left - spot.x, e.clientY - box.top - spot.y) < spot.r + (e.pointerType === "touch" ? 36 : 22)
    }
    const drag = (e: PointerEvent) => {
      if (!grip || !swing) return
      const box = el.getBoundingClientRect()
      cursor.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2)
      ray.setFromCamera(cursor, camera)
      const from = swing.root.worldToLocal(ray.ray.origin.clone()).divideScalar(1000), { x, y, z } = ray.ray.direction
      mass = hold([from.x, from.y, from.z], [x, y, z])
      grip.path = [...grip.path.slice(-15), { at: mass, time: e.timeStamp }]
    }
    const letGo = (e: PointerEvent) => {
      if (!grip || e.pointerId !== grip.id) return
      mass = release(grip.path, e.timeStamp)
      grip = undefined
      owed = 0
      setTop((peak = fastest(mass)))
    }
    // Without this the page would scroll under the finger that holds the mass.
    const keep = (e: TouchEvent) => { if (grip) e.preventDefault() }

    // The visitor can turn the machine. It coasts, then comes back to the scripted view.
    const turn = { az: 0, el: 0, vAz: 0, vEl: 0, held: false, x: 0, y: 0, idle: 0 }
    const down = (e: PointerEvent) => {
      if (grip) return
      if (e.button === 0 && over(e)) {
        grip = { id: e.pointerId, path: [] }
        played = true
        turn.vAz = turn.vEl = 0
        trail.clear()
        rosette.clear()
        el.setPointerCapture(e.pointerId)
        drag(e)
        return
      }
      if (e.pointerType === "touch" || e.button !== 0) return
      turn.held = true; turn.x = e.clientX; turn.y = e.clientY
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (grip) { if (e.pointerId === grip.id) drag(e); return }
      if (!turn.held) return
      turn.vAz = -(e.clientX - turn.x) * 0.3; turn.vEl = (e.clientY - turn.y) * 0.2
      turn.az += turn.vAz; turn.el += turn.vEl
      turn.x = e.clientX; turn.y = e.clientY; turn.idle = 0
    }
    const up = (e: PointerEvent) => { letGo(e); turn.held = false }
    el.addEventListener("touchstart", keep, { passive: false })
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)

    let size = ""
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight, ratio = Math.min(window.devicePixelRatio, 2)
      // A phone fires this each time its address bar slides away, and setting the same size again would blank the canvas.
      if (size === (size = `${w} ${h} ${ratio}`)) return
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      shared.uRes.value.set(w * ratio, h * ratio)
      shared.uPixel.value = ratio
      camera.aspect = w / h
    }
    resize()
    window.addEventListener("resize", resize)

    const read = () => {
      const r = section.getBoundingClientRect()
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)))
    }
    let shown = read(), born = Infinity, last = performance.now(), frame = 0, shotNow = -1, spreadLast = -1
    const point = new THREE.Vector3()

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const box = section.getBoundingClientRect()
      if (box.bottom < 0 || document.hidden) return
      const goal = read()
      shown = calm || Math.abs(goal - shown) > 0.4 ? goal : shown + (goal - shown) * (1 - Math.exp(-dt * 7))
      const { pose, shot } = take(shown)
      if (shot !== shotNow) setShot((shotNow = shot))
      if (!calm) shared.uTime.value += dt

      // Opening. The car turns in pressure colours, slows down, and drains to line art.
      const age = calm ? 9 : (now - born) / 1000
      const spin = age < 2.8 ? (1 - Math.max(0, age) / 2.8) ** 2 : 0
      const colour = 1 - ease(Math.min(1, Math.max(0, (age - 1.9) / 1.1)))

      if (!turn.held && !grip) {
        turn.idle += dt
        const slow = Math.exp(-dt * 3.2)
        turn.az += turn.vAz *= slow
        turn.el += turn.vEl *= slow
        if (turn.idle > 1.6) { const back = Math.exp(-dt * 2.2); turn.az *= back; turn.el *= back }
      }
      const az = THREE.MathUtils.degToRad(pose.az + turn.az - 250 * spin)
      const el2 = THREE.MathUtils.degToRad(Math.min(80, Math.max(1.5, pose.el + turn.el + 14 * spin)))
      // A phone on its side is so short that the menu would cover the top of the machine.
      const dist = pose.dist * Math.max(el.clientHeight < 500 ? 1.25 : 1, (1.42 * pose.tall) / camera.aspect)
      camera.position.set(pose.at[0] + dist * Math.cos(el2) * Math.cos(az), pose.at[1] + dist * Math.cos(el2) * Math.sin(az), pose.at[2] + dist * Math.sin(el2))
      camera.lookAt(pose.at[0], pose.at[1], pose.at[2])
      const w = el.clientWidth, h = el.clientHeight, wide = camera.aspect > 1
      camera.setViewOffset(w, h, wide ? -0.09 * w * pose.shift : 0, (wide ? 0.05 : 0.1) * h * pose.shift, w, h)

      if (car) {
        car.root.visible = grounds[0].visible = Math.abs(pose.at[0]) < 14
        car.uniforms.uJet.value = Math.max(pose.jet, colour)
        if (car.streams) car.streams.material.uniforms.uAir.value = Math.max(pose.air, colour * 0.9)
      }
      if (weld) {
        weld.root.visible = grounds[1].visible = Math.abs(pose.at[0] - STATION) < 14
        for (const q of burst) q.group.position.copy(q.by).multiplyScalar(pose.burst)
        cradle.rotation.x = THREE.MathUtils.degToRad(45 * ease(Math.min(1, pose.tip * 2)))
        // Once the cradle is down, the specimen slides off it into the bin.
        if (specimen) specimen.position.y -= 165 * Math.max(0, pose.tip * 2 - 1) ** 2
        grounds[1].material.uniforms.uShadow.value = 1 - pose.burst
      }
      if (motor && outline) {
        motor.root.visible = grounds[2].visible = Math.abs(pose.at[0] - GEAR) < 14
        const s = pose.spread, y = -128 + 128 * Math.min(1, pose.cut)
        for (const q of shafts) {
          q.group.position.copy(q.by).multiplyScalar(s)
          // The housings leave halfway through the whip, once the shafts have come apart.
          if (q.stays) q.group.visible = s < 0.5
        }
        const whole = pose.cut <= 0 || s > 0.5
        motor.uniforms.uCut.value = whole ? -100 : y * GEAR_SCALE
        outline.update(whole ? -1e4 : y, s !== spreadLast)
        spreadLast = s
        grounds[2].material.uniforms.uShadow.value = 1 - s
      }

      if (bench) {
        bench.root.visible = grounds[4].visible = Math.abs(pose.at[0] - QUADRANT) < 14
        bench.uniforms.uJet.value = pose.jet
        if (bench.streams) bench.streams.material.uniforms.uAir.value = pose.air
        const a = shared.uTime.value * 1.2
        for (const g of rotor) {
          g.rotation.x = a
          g.position.set(0, AXIS * Math.sin(a), AXIS * (1 - Math.cos(a)))
        }
      }

      spot.r = 0
      if (swing) {
        swing.root.visible = grounds[3].visible = Math.abs(pose.at[0] - PENDULUM) < 14
        if (swing.root.visible) {
          if (!grip && (!calm || played)) for (owed += dt; owed >= 1 / 60; owed -= 1 / 60) tick()
          const [x, y, z, vx, vy, vz] = mass
          arm.set(x, y, z)
          for (const q of swing.parts) if (q.name !== "tripod") q.group.quaternion.setFromUnitVectors(hanging, arm)
          swing.uniforms.uJet.value = pose.jet
          swing.uniforms.uGain.value = Math.hypot(vx, vy, vz) / peak
          grounds[3].material.uniforms.uAt.value.set(x, y).multiplyScalar(1000 * PENDULUM_SCALE)
          // Where the mass is on screen, to know when a pointer lands on it.
          if (shot >= PENDULUM_SHOT) {
            swing.root.localToWorld(point.copy(arm).multiplyScalar(1000))
            spot.r = (75 * PENDULUM_SCALE * h) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(point))
            camera.updateMatrixWorld()
            point.project(camera)
            spot.x = ((point.x + 1) / 2) * w
            spot.y = ((1 - point.y) / 2) * h
          }
        }
      }

      renderer.render(scene, camera)

      if (name.current) name.current.style.transform = `translate3d(${(-shown * 60).toFixed(2)}vw,0,0)`
      pinned.forEach(({ label, group, centre }) => {
        const tag = tags.current[labels.indexOf(label)]
        if (!tag) return
        const on = label.shots.includes(shot) && !(played && label.machine === "pendulum")
        tag.style.opacity = on ? "1" : "0"
        if (!on) return
        point.copy(centre)
        group.localToWorld(point).project(camera)
        const x = ((point.x + 1) / 2) * w
        tag.classList.toggle("plate-tag-left", x + tag.offsetWidth > w)
        tag.style.transform = `translate3d(${x.toFixed(1)}px,${(((1 - point.y) / 2) * el.clientHeight).toFixed(1)}px,0)`
      })
    }
    frame = requestAnimationFrame(draw)

    return () => {
      stop.abort()
      clearTimeout(retry)
      cancelAnimationFrame(frame)
      el.removeEventListener("webglcontextlost", lost)
      window.removeEventListener("resize", resize)
      el.removeEventListener("touchstart", keep)
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() }
      })
      renderer.dispose()
    }
  }, [life])

  const now = shots[shot]
  const onStage = now?.machine ?? "car"
  const decimal = (v: number) => v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const go = (i: number) => {
    const el = track.current
    if (el) window.scrollTo({ top: el.offsetTop + middle(i) * (el.offsetHeight - window.innerHeight), behavior: still ? "auto" : "smooth" })
  }

  return (
    <section id="work" ref={track} className="plate-take" style={{ "--shots": SHOTS } as CSSProperties} aria-label={stage.label}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h1 ref={name} className="plate-name" style={{ opacity: shot === 0 ? 1 : 0 }}>
          {site.name}
        </h1>
        {broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/brake-gear-motor.jpg" alt={stage.fallback} className="absolute inset-0 m-auto max-h-[60%]" />
        ) : (
          <canvas key={life} ref={canvas} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" aria-hidden="true" />
        )}

        {/* In the close views of the board the drawing fills the screen, so the menu and the text get white behind them. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: onStage === "quadrant" && shot >= CURRENT_SHOT && shot < PENDULUM_SHOT - 1 ? 1 : 0,
            background: "linear-gradient(#fff 4.5rem, transparent 8rem), linear-gradient(to top, #fff 6.5rem, transparent 13rem)",
          }}
        />

        {labels.map((l, i) => (
          <span key={l.part} ref={(n) => { tags.current[i] = n }} className="plate-tag" aria-hidden="true">
            <i />
            {stage.parts[l.part]}
          </span>
        ))}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-8 md:px-10">
          {now ? (
            <>
              {now.formula && (
                <figure key={now.formula} className={now.formula === "cp" ? "plate-formula plate-centred" : "plate-formula"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/plate/${now.formula}.svg`} alt={stage.formulas[now.formula].alt} />
                  <figcaption>{stage.formulas[now.formula].note}</figcaption>
                </figure>
              )}
              <h2 className="plate-title"><Typed text={stage.titles[now.machine]} still={still} /></h2>
              <p className="plate-line">
                {stage.lines[shot - 1]}
                {now.film && <a href={now.film} className="plate-link pointer-events-auto ml-3 whitespace-nowrap">{stage.film}</a>}
              </p>
            </>
          ) : (
            <>
              <p className="plate-title">{site.school}</p>
              <p className="plate-line">{stage.intro}</p>
            </>
          )}
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/plate/logo-ensam.png" alt="ENSAM Meknès" className="absolute right-14 top-[5.2rem] w-20 [@media(max-height:500px)]:bottom-8 [@media(max-height:500px)]:top-auto md:bottom-8 md:right-20 md:top-auto md:w-28" />
        <svg viewBox="0 0 45 30" className="absolute right-6 top-[5.9rem] w-6 [@media(max-height:500px)]:bottom-9 [@media(max-height:500px)]:top-auto md:bottom-9 md:right-10 md:top-auto md:w-7" role="img" aria-label={stage.flag}>
          <path fill="#c1272d" d="M0 0h45v30H0z" />
          <path fill="none" stroke="#006233" strokeWidth="1.5" d="M22.5 8l4.1 12.7L15.8 12.8h13.4L18.4 20.7z" />
        </svg>

        {(shot === 1 || (onStage === "quadrant" && shot >= CURRENT_SHOT) || shot === PENDULUM_SHOT) && (
          <div key={onStage} className="plate-scale" aria-hidden="true">
            {(shot === 1 ? ["1", "0", decimal(-1.5)] : onStage === "quadrant" ? ["24 V", "0"] : [`${decimal(top)} m/s`, "0"]).map((v) => <span key={v}>{v}</span>)}
          </div>
        )}

        <nav aria-label={stage.machines} className="absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col gap-3 md:right-10 md:flex">
          {shots.map((s, i) => (
            <button key={i} onClick={() => go(i)} aria-label={s ? `${stage.titles[s.machine]}, ${stage.view} ${i}` : stage.start} aria-current={shot === i} className="plate-step" />
          ))}
        </nav>
        {!broken && !loaded.includes(onStage) && <p className="plate-line absolute left-1/2 top-1/2 -translate-x-1/2">{stage.loading}</p>}
      </div>
    </section>
  )
}
