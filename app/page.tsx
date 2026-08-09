import type { Metadata } from 'next'
import { BuilderExperience } from '@/components/builder-experience'

// When a passport is shared via the "Share to X" link, we route back here
// with ?name=&title= so X's link-preview crawler sees THIS person's card
// (via /api/og) instead of the generic site default in app/layout.tsx.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; title?: string }>
}): Promise<Metadata> {
  const params = await searchParams
  const name = params.name?.trim().slice(0, 40)
  if (!name) return {}

  const title = params.title?.trim().slice(0, 30)
  const ogUrl = `/api/og?name=${encodeURIComponent(name)}${title ? `&title=${encodeURIComponent(title)}` : ''}`
  const cardTitle = `${name}'s Builder Passport — Hacker House Goa 2026`
  const description = 'Get your own Builder Passport for Hacker House Goa 2026.'

  return {
    openGraph: {
      title: cardTitle,
      description,
      type: 'website',
      images: [{ url: ogUrl, width: 1200, height: 630, alt: cardTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: cardTitle,
      description,
      images: [ogUrl],
    },
  }
}

export default function Page() {
  return <BuilderExperience />
}
