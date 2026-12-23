import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { PublicReviewView } from '@/components/public-review/PublicReviewView'
import { getPublicBusinessPageData } from '@/lib/public-business'

interface PageProps {
  params: Promise<{
    slug: string
  }>
  searchParams?: Promise<{
    rating?: string
  }>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const data = await getPublicBusinessPageData(slug)

  if (!data || !data.isVerified || (data.businessData.status && data.businessData.status !== 'active')) {
    return {
      title: 'Feedback — ReviewNest',
    }
  }

  return {
    title: `Share Feedback for ${data.businessData.name} — ReviewNest`,
    description: `Share private feedback directly with ${data.businessData.name}.`,
    robots: 'noindex, nofollow',
  }
}

export default async function InternalFeedbackPage({ params, searchParams }: PageProps) {
  const { slug } = await params
  const resolvedSearch = searchParams ? await searchParams : {}
  const parsedRating = Number(resolvedSearch.rating)
  const initialRating =
    Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 3
      ? Math.round(parsedRating)
      : 3

  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  const data = await getPublicBusinessPageData(slug, user)
  if (!data) {
    notFound()
  }

  const { businessData, isVerified, canPreview, initialPromptIndex, supportContact } = data

  if (businessData.status && businessData.status !== 'active') {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 max-w-md shadow-sm">
          <h2 className="text-xl font-bold text-neutral-900">{businessData.name}</h2>
          <p className="mt-2 text-sm text-neutral-500 leading-relaxed">
            This feedback page is currently inactive. Please check back later or contact the
            business directly.
          </p>
        </div>
      </div>
    )
  }

  if (!isVerified && !canPreview) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 max-w-md shadow-sm">
          <h2 className="text-xl font-bold text-neutral-900">{businessData.name}</h2>
          <p className="mt-2 text-sm text-neutral-500 leading-relaxed">
            This business feedback page is currently pending admin verification.
          </p>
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
      initialRating={initialRating}
    />
  )
}
