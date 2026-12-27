"use client"

import { useEffect, useRef, useState } from "react"
import { useContent } from "@/lib/language"
import { LENGTH, play } from "@/lib/melody"

const KEY = "sound"

/** Plays the opening melody at the first click or key press, the earliest a browser allows. */
export function OpeningSound() {
  const { ui } = useContent()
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
    // A phone keeps playing behind the lock screen or another app unless it is told not to.
    const hide = () => { void (document.hidden ? sound.current?.suspend() : sound.current?.resume()) }
    document.addEventListener("visibilitychange", hide)
    return () => { done(); document.removeEventListener("visibilitychange", hide); stop() }
  }, [])

  const toggle = () => {
    try { localStorage.setItem(KEY, on ? "off" : "on") } catch {}
    if (on) stop()
    else start()
  }

  return (
    <button ref={button} type="button" onClick={toggle} className="fixed right-[6.6rem] top-5 z-[55] h-10 px-2 text-xs text-foreground-tertiary hover:text-foreground md:bottom-1 md:right-10 md:top-auto md:z-40 md:h-auto md:bg-background md:px-1 md:py-1">
      {on ? ui.mute : ui.playSound}
    </button>
  )
}
