import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { PublicReviewView } from '@/components/public-review/PublicReviewView'
import { getPublicBusinessUrl } from '@/lib/site-url'
import { getPublicBusinessPageData } from '@/lib/public-business'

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
    if (!business || !business.isVerified || (business.status && business.status !== 'active')) {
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
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  const data = await getPublicBusinessPageData(slug, user)
  if (!data) {
    notFound()
  }

  const { businessDoc, businessData, isVerified, canPreview, initialPromptIndex, supportContact } = data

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

  if (!isVerified && !canPreview) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 max-w-md shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-neutral-900">{businessDoc.name}</h2>
          <p className="mt-2 text-sm text-neutral-500 leading-relaxed">
            This business review page is currently pending admin verification. Only verified
            businesses are visible on public pages.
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

  return (
    <PublicReviewView
      business={businessData}
      supportContact={supportContact}
      isPreview={!isVerified && canPreview}
      initialPromptIndex={initialPromptIndex}
    />
  )
}
