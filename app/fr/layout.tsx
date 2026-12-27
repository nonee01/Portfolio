import type { ReactNode } from "react"
import { Document, metadataFor } from "@/components/document"
import { fr } from "@/lib/content.fr"

export { viewport } from "@/components/document"
export const metadata = metadataFor(fr)

export default function Layout({ children }: { children: ReactNode }) {
  return <Document words={fr}>{children}</Document>
}
