"use client"

import { createContext, useContext, useState, type MouseEvent, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { en, titleOf, type Lang } from "./content"
import { fr } from "./content.fr"

const words = { en, fr }
const Words = createContext({ ...en, change: (_: MouseEvent) => {} })

/** Chooses the words for everything inside it, and swaps them in place so the machines, the music and the reader stay put. */
export function Language({ lang: first, children }: { lang: Lang; children: ReactNode }) {
  const [lang, setLang] = useState(first)
  const now = words[lang]
  const change = (e: MouseEvent) => {
    // A new tab or window opens the other page as any link does.
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    const next = words[now.other.lang]
    // French runs longer, so hold the row or section in the middle of the screen where it is.
    const here = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(".plate-row, section")
    const top = here?.getBoundingClientRect().top ?? 0
    flushSync(() => setLang(next.lang))
    if (here) window.scrollBy({ top: here.getBoundingClientRect().top - top, behavior: "instant" })
    document.documentElement.lang = next.lang
    document.title = titleOf(next)
    window.history.replaceState(null, "", next.path + window.location.hash)
  }
  return <Words.Provider value={{ ...now, change }}>{children}</Words.Provider>
}

export const useContent = () => useContext(Words)
