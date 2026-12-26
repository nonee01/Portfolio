import localFont from "next/font/local"
import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import { Analytics } from "@vercel/analytics/react"
import { site } from "@/lib/content"
import { JsonLd } from "./json-ld"
import { OpeningSound } from "@/components/opening-sound"
import "./globals.css"

// Long for a search result, which cuts around 60 characters, but the tab,
// the share card and the bookmark all show the whole programme.
const title = `${site.name} · ${site.role} · ${site.track}`

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  openGraph: {
    title,
    description: site.description,
    url: site.url,
    siteName: site.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: site.description,
  },
}

const heros = localFont({
  src: [
    { path: "./fonts/heros-regular.woff", weight: "400" },
    { path: "./fonts/heros-bold.woff", weight: "700" },
  ],
  variable: "--font-heros",
})

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={heros.variable}>
      <body className="font-sans antialiased">
        {children}
        <OpeningSound />
        <JsonLd />
        <Analytics />
      </body>
    </html>
  )
}
