"use client"

import { Coffee, Github, Linkedin } from "lucide-react"
import { site } from "@/lib/content"
import { useContent } from "@/lib/language"

export function Footer() {
  const { lang, ui } = useContent()
  return (
    <footer className="border-t border-border py-10">
      <div className="container-xl flex flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="meta-text text-foreground-tertiary">
          © {new Date().getFullYear()} {site.name}. {ui.carBy}{" "}
          <a className="underline" href="https://sketchfab.com/3d-models/scuderia-ferrari-f1-sf23-2023-ecb0f812bc454331bbe721655b0780ec">Redgrund</a>, {ui.simplified},{" "}
          <a className="underline" href={`https://creativecommons.org/licenses/by/4.0/${lang === "fr" ? "deed.fr" : ""}`}>CC BY 4.0</a>.
        </p>
        <div className="flex items-center gap-7">
          <a
            href={site.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="meta-text inline-flex items-center gap-2 text-foreground-tertiary transition-colors duration-300 hover:text-tn-blue"
          >
            <Linkedin className="h-4 w-4" />
            LinkedIn
          </a>
          <a
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
            className="meta-text inline-flex items-center gap-2 text-foreground-tertiary transition-colors duration-300 hover:text-tn-blue"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
          <a
            href={site.coffee}
            target="_blank"
            rel="noopener noreferrer"
            className="meta-text group inline-flex items-center gap-2 text-foreground-tertiary transition-colors duration-300 hover:text-tn-blue"
          >
            <Coffee className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" />
            {ui.coffee}
          </a>
        </div>
      </div>
    </footer>
  )
}
