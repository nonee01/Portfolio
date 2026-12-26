"use client"

import { motion } from "framer-motion"
import { about, site } from "@/lib/content"

const ease = [0.25, 0.1, 0.25, 1] as const

const item = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
}

const container = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
}

const reveal = { variants: container, initial: "hidden", whileInView: "visible", viewport: { once: true, margin: "-15%" } } as const

export function AboutSection() {
  return (
    <section id="about" className="section-spacing">
      <div className="container-xl">
        <motion.div {...reveal} className="grid gap-12 md:grid-cols-[1fr_15rem] lg:gap-20">
          <div>
            <motion.h2 variants={item} className="section-title mb-8">About</motion.h2>
            <motion.p variants={item} className="mb-10 max-w-2xl text-[clamp(1.8rem,4.6vw,3.2rem)] font-bold leading-[1.08] tracking-tight text-foreground">
              {about.lead}
            </motion.p>
            <div className="max-w-2xl space-y-5">
              {about.paragraphs.map((text) => (
                <motion.p key={text} variants={item} className="body-text text-foreground-secondary">{text}</motion.p>
              ))}
              <motion.p variants={item} className="meta-text text-foreground-tertiary">{about.quiet}</motion.p>
            </div>
          </div>

          <motion.div variants={item} className="order-first w-40 md:order-none md:w-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/yassine.jpg" alt={site.name} width={480} height={600} className="w-full grayscale" />
          </motion.div>
        </motion.div>

        <motion.ol {...reveal} className="plate-path mt-16" aria-label="Path so far, and what comes next">
          {about.path.map((step) => (
            <motion.li key={step.when} variants={item} className={step.next ? "plate-next" : undefined}>
              <span className="mono text-xs uppercase tracking-[0.15em]">{step.when}</span>
              <strong>{step.what}</strong>
              <span className="meta-text text-foreground-secondary">{step.detail}</span>
              {step.next && (
                <span className="meta-text mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  <a href={site.cv} className="plate-link">Download my CV</a>
                  <a href={`mailto:${site.email}`} className="plate-link">Write to me</a>
                </span>
              )}
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  )
}
