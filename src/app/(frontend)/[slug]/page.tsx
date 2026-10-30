import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  PublicReviewView,
  type PublicBusinessData,
} from '@/components/public-review/PublicReviewView'
import { getPublicBusinessUrl } from '@/lib/site-url'

interface PageProps {
  params: Promise<{
    slug: string
  }>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  try {
    const res = await payload.find({
      collection: 'businesses',
      where: {
        slug: { equals: slug },
      },
      depth: 1,
      limit: 1,
      overrideAccess: true,
    })

    const business = res.docs[0]
    if (!business) {
      return {
        title: 'Review Page Not Found — ReviewNest',
      }
    }

    let logoUrl: string | undefined
    if (business.logo && typeof business.logo === 'object' && 'url' in business.logo) {
      logoUrl = (business.logo as { url?: string }).url || undefined
    }

    return {
      title: `Review ${business.name} — ReviewNest`,
      description:
        business.description ||
        `Share your experience and leave a review for ${business.name} on Google.`,
      openGraph: {
        title: `Review ${business.name}`,
        description:
          business.description ||
          `Share your experience and leave a review for ${business.name} on Google.`,
        url: getPublicBusinessUrl(slug),
        images: logoUrl ? [{ url: logoUrl }] : undefined,
      },
    }
  } catch {
    return {
      title: 'Business Review — ReviewNest',
    }
  }
}

export default async function PublicBusinessPage({ params }: PageProps) {
  const { slug } = await params
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  let businessDoc
  try {
    const res = await payload.find({
      collection: 'businesses',
      where: {
        slug: { equals: slug },
      },
      depth: 1,
      limit: 1,
      overrideAccess: true,
    })
    businessDoc = res.docs[0]
  } catch (err) {
    console.error('Error fetching business by slug:', err)
  }

  if (!businessDoc) {
    notFound()
  }

  // Handle inactive or suspended status
  if (businessDoc.status && businessDoc.status !== 'active') {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 max-w-md shadow-sm">
          <h2 className="text-xl font-bold text-neutral-900">{businessDoc.name}</h2>
          <p className="mt-2 text-sm text-neutral-500 leading-relaxed">
            This review page is currently inactive. Please check back later or contact the business
            directly.
          </p>
          <a
            href="/"
            className="mt-5 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            Go to ReviewNest Home
          </a>
        </div>
      </div>
    )
  }

  let logoUrl: string | undefined
  if (businessDoc.logo && typeof businessDoc.logo === 'object' && 'url' in businessDoc.logo) {
    logoUrl = (businessDoc.logo as { url?: string }).url || undefined
  }

  let bannerUrl: string | undefined
  if (businessDoc.banner && typeof businessDoc.banner === 'object' && 'url' in businessDoc.banner) {
    bannerUrl = (businessDoc.banner as { url?: string }).url || undefined
  }

  const businessData: PublicBusinessData = {
    id: String(businessDoc.id),
    name: businessDoc.name,
    slug: businessDoc.slug,
    category: businessDoc.category || undefined,
    description: businessDoc.description || undefined,
    status: businessDoc.status || 'active',
    email: businessDoc.email || undefined,
    phone: businessDoc.phone || undefined,
    website: businessDoc.website || undefined,
    address: businessDoc.address || undefined,
    googleReviewUrl: businessDoc.googleReviewUrl,
    settings: businessDoc.settings || undefined,
    savedReviews: businessDoc.savedReviews || undefined,
    logoUrl,
    bannerUrl,
  }

  return <PublicReviewView business={businessData} />
}
