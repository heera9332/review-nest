import React from 'react'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload, type Where } from 'payload'
import config from '@/payload.config'
import { BusinessesPageClient, BusinessItem } from './BusinessesPageClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Businesses — ReviewNest',
  description: 'Manage your business profiles, public review pages, and destinations.',
}

export default async function BusinessesPage() {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard/businesses')
  }

  let businesses: BusinessItem[] = []
  try {
    const where: Where | undefined =
      user.role === 'admin' ? undefined : { owner: { equals: user.id } }
    const res = await payload.find({
      collection: 'businesses',
      where,
      depth: 1,
      limit: 100,
      overrideAccess: true,
      sort: '-createdAt',
    })

    businesses = res.docs.map((doc) => {
      let logoUrl: string | undefined
      if (doc.logo && typeof doc.logo === 'object' && 'url' in doc.logo) {
        logoUrl = (doc.logo as { url?: string }).url || undefined
      }

      let bannerUrl: string | undefined
      if (doc.banner && typeof doc.banner === 'object' && 'url' in doc.banner) {
        bannerUrl = (doc.banner as { url?: string }).url || undefined
      }

      return {
        id: String(doc.id),
        name: doc.name,
        category: doc.category || undefined,
        slug: doc.slug,
        status: doc.status || 'active',
        description: doc.description || undefined,
        email: doc.email || undefined,
        phone: doc.phone || undefined,
        website: doc.website || undefined,
        googleReviewUrl: doc.googleReviewUrl || undefined,
        address: doc.address || undefined,
        settings: doc.settings || undefined,
        savedReviews: doc.savedReviews || undefined,
        stats: doc.stats
          ? {
              views: doc.stats.views ?? 0,
              googleClicks: doc.stats.googleClicks ?? 0,
              qrScans: doc.stats.qrScans ?? 0,
              lastVisitedAt: doc.stats.lastVisitedAt || null,
            }
          : { views: 0, googleClicks: 0, qrScans: 0, lastVisitedAt: null },
        logoUrl,
        bannerUrl,
        updatedAt: doc.updatedAt,
      }
    })
  } catch (err) {
    console.error('Failed to fetch businesses in BusinessesPage:', err)
  }

  return <BusinessesPageClient initialBusinesses={businesses} />
}
