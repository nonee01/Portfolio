import localFont from "next/font/local"
import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import { Analytics } from "@vercel/analytics/react"
import { site, titleOf, type Content } from "@/lib/content"
import { Language } from "@/lib/language"
import { JsonLd } from "./json-ld"
import { OpeningSound } from "@/components/opening-sound"
import "@/app/globals.css"

export function metadataFor(words: Content): Metadata {
  const { description, path, lang } = words, title = titleOf(words)
  return {
    metadataBase: new URL(site.url),
    title,
    description,
    authors: [{ name: site.name, url: site.url }],
    alternates: { canonical: path, languages: { en: "/", fr: "/fr", "x-default": "/" } },
    openGraph: {
      title,
      description,
      url: path,
      siteName: site.name,
      locale: lang === "fr" ? "fr_FR" : "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

const heros = localFont({
  src: [
    { path: "../app/fonts/heros-regular.woff", weight: "400" },
    { path: "../app/fonts/heros-bold.woff", weight: "700" },
  ],
  variable: "--font-heros",
})

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
}

/** The whole page around the sections, in one language. */
export function Document({ words, children }: { words: Content; children: ReactNode }) {
  return (
    <html lang={words.lang} className={heros.variable}>
      <body className="font-sans antialiased">
        <Language lang={words.lang}>
          {children}
          <OpeningSound />
        </Language>
        <JsonLd words={words} />
        <Analytics />
      </body>
    </html>
  )
}
