import type { ReactNode } from "react"
import { Document, metadataFor } from "@/components/document"
import { en } from "@/lib/content"

export { viewport } from "@/components/document"
export const metadata = metadataFor(en)

export default function Layout({ children }: { children: ReactNode }) {
  return <Document words={en}>{children}</Document>
}
