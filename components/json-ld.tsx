import { site, type Content } from "@/lib/content"

export function JsonLd({ words }: { words: Content }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    url: site.url,
    jobTitle: words.role,
    description: words.description,
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "ENSAM Meknès",
    },
    // The actual programme, so the structured data matches the transcript.
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: words.degree.category,
      educationalLevel: words.degree.level,
      name: words.degree.name,
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Meknès",
      addressCountry: "MA",
    },
    sameAs: [site.github, site.linkedin],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}
