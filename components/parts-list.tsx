"use client"

import { useEffect, useRef } from "react"
import type { Project } from "@/lib/content"
import { useContent } from "@/lib/language"

/** Plays only while it is on screen, and never for visitors who asked for less motion. */
function Loop({ video }: { video: NonNullable<Project["video"]> }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause() }, { threshold: 0.4 })
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  // A phone that cannot decode the film gets its poster back instead of an empty box.
  return <video ref={ref} src={video.src} poster={video.poster} muted loop playsInline preload="none" aria-label={video.alt} onError={(e) => e.currentTarget.load()} />
}

export function PartsList() {
  const { nav, projects, ui } = useContent()
  return (
    <section id="projects" className="section-spacing">
      <div className="container-xl">
        <h2 className="section-title mb-12">{nav.projects}</h2>
        <ol className="border-t border-foreground">
          {projects.map((p, i) => (
            <li key={p.id} className="plate-row group">
              <span className="plate-number">{i + 1}</span>
              <div>
                <h3 className="project-title">{p.title}</h3>
                <p className="project-description mt-3 max-w-2xl text-foreground-secondary">{p.blurb}</p>
                <p className="meta-text mt-4 text-foreground-tertiary">{p.stack.join(", ")}</p>
                {p.repo && (
                  <a href={p.repo} target="_blank" rel="noopener noreferrer" className="plate-link mt-4 inline-block">
                    {ui.source}<span className="sr-only"> {ui.of} {p.title}</span>
                  </a>
                )}
              </div>
              <div className="plate-media">
                {p.video ? <Loop video={p.video} /> : p.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image.src} alt={p.image.alt} loading="lazy" />
                )}
                {p.more && (
                  <div className="mt-3 grid grid-cols-2 gap-3 border-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.more.map((m) => <img key={m.src} src={m.src} alt={m.alt} loading="lazy" />)}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
