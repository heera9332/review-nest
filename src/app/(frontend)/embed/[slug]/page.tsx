import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { cookies as getCookies } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  PublicReviewView,
  type PublicBusinessData,
} from '@/components/public-review/PublicReviewView'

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
        title: 'Review Widget — ReviewNest',
      }
    }

    return {
      title: `Review ${business.name} — ReviewNest Widget`,
      robots: 'noindex, follow',
    }
  } catch {
    return {
      title: 'Review Widget — ReviewNest',
    }
  }
}

export default async function EmbedBusinessPage({ params }: PageProps) {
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
    console.error('Error fetching business by slug for embed:', err)
  }

  if (!businessDoc) {
    notFound()
  }

  if (businessDoc.status && businessDoc.status !== 'active') {
    return (
      <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-4 text-center">
        <p className="text-xs text-neutral-500">This review widget is currently inactive.</p>
      </div>
    )
  }

  // Only verified businesses are shown in the public embed widget
  if (!businessDoc.isVerified) {
    return (
      <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-4 text-center">
        <p className="text-xs text-neutral-500 font-medium">
          This review widget is currently pending admin verification.
        </p>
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
    isVerified: Boolean(businessDoc.isVerified),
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

  // Saved reviews random selection per session without repetition
  const allSavedReviews = businessDoc.savedReviews || []
  const availableLocales = Array.from(new Set(allSavedReviews.map((r) => r.locale).filter(Boolean)))
  const defaultLocale = availableLocales.length > 0 ? availableLocales[0] : 'en'
  const filteredPrompts = allSavedReviews.filter((r) =>
    availableLocales.length > 0 ? r.locale === defaultLocale : true,
  )

  let initialPromptIndex = 0
  if (filteredPrompts.length > 0) {
    let seenIdentifiers: string[] = []
    try {
      const cookieStore = await getCookies()
      const sessionCookieKey = `rn_seen_prompts_${businessDoc.id}_${defaultLocale}`
      const storedCookie = cookieStore.get(sessionCookieKey)?.value
      if (storedCookie) {
        seenIdentifiers = JSON.parse(decodeURIComponent(storedCookie))
      }
    } catch {
      // ignore cookie read errors in restricted contexts
    }

    const unseenPrompts = filteredPrompts
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !seenIdentifiers.includes(item.id || item.review))

    if (unseenPrompts.length > 0) {
      const randomCandidate = unseenPrompts[Math.floor(Math.random() * unseenPrompts.length)]
      initialPromptIndex = randomCandidate.index
    } else {
      initialPromptIndex = Math.floor(Math.random() * filteredPrompts.length)
    }
  }

  return (
    <div className="p-2 bg-transparent">
      <PublicReviewView business={businessData} isEmbed={true} initialPromptIndex={initialPromptIndex} />
    </div>
  )
}
