"use client"

import { useEffect, useRef, useState } from "react"
import { LENGTH, play } from "@/lib/melody"

const KEY = "sound"

/** Plays the opening melody at the first click or key press, the earliest a browser allows. */
export function OpeningSound() {
  const button = useRef<HTMLButtonElement>(null)
  const sound = useRef<AudioContext | null>(null)
  const [on, setOn] = useState(false)

  const stop = () => {
    void sound.current?.close()
    sound.current = null
    setOn(false)
  }
  const start = () => {
    if (sound.current) return
    const ctx = new AudioContext(), volume = ctx.createGain()
    sound.current = ctx
    volume.gain.value = 0.95
    volume.connect(ctx.destination)
    setOn(true)
    // In a task of its own, so the click that started it does not feel heavy.
    setTimeout(() => {
      if (sound.current !== ctx) return
      play(ctx, volume, ctx.currentTime + 0.15)
      const clock = ctx.createConstantSource()
      clock.onended = () => { if (sound.current === ctx) stop() }
      clock.start()
      clock.stop(ctx.currentTime + LENGTH + 0.5)
    })
  }

  useEffect(() => {
    const first = (e: Event) => {
      // The button has its own handler, and shortcuts or Tab are not a request for music.
      if (button.current?.contains(e.target as Node)) return done()
      if (e instanceof KeyboardEvent && (e.ctrlKey || e.metaKey || e.altKey || ["Tab", "Escape", "Shift"].includes(e.key))) return
      done()
      start()
    }
    const done = () => {
      window.removeEventListener("click", first)
      window.removeEventListener("keydown", first)
    }
    let muted = false
    try { muted = localStorage.getItem(KEY) === "off" } catch {}
    if (!muted) {
      window.addEventListener("click", first)
      window.addEventListener("keydown", first)
    }
    return () => { done(); stop() }
  }, [])

  const toggle = () => {
    try { localStorage.setItem(KEY, on ? "off" : "on") } catch {}
    if (on) stop()
    else start()
  }

  return (
    <button ref={button} type="button" onClick={toggle} className="fixed bottom-1 right-6 z-40 bg-background px-1 py-1 text-xs text-foreground-tertiary hover:text-foreground md:right-10">
      {on ? "Mute" : "Play sound"}
    </button>
  )
}
