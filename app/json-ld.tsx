import { site } from "@/lib/content"

export function JsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    url: site.url,
    jobTitle: site.role,
    description: site.description,
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "ENSAM Meknès",
    },
    // The actual programme, so the structured data matches the transcript.
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "Engineering degree (in progress)",
      educationalLevel: "3rd year",
      name: "Electromechanical Engineering, Industrial Digitalization option",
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
