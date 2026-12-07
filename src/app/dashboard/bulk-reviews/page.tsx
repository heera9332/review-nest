import React from 'react'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  BulkReviewImportView,
  type BusinessSummary,
} from '@/components/bulk-reviews/BulkReviewImportView'
import { isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Bulk Review Import — ReviewNest',
  description: 'Import multiple reviews at once using JSON or CSV data.',
}

export default async function BulkReviewsPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard/bulk-reviews')
  }

  if (!isStaffUser(user)) {
    redirect('/dashboard')
  }

  const resolvedParams = searchParams ? await searchParams : {}
  const targetBusiness =
    typeof resolvedParams.business === 'string'
      ? resolvedParams.business.trim()
      : undefined

  // Fetch businesses
  let businesses: BusinessSummary[] = []
  try {
    const res = await payload.find({
      collection: 'businesses',
      where: isStaffUser(user) ? undefined : { owner: { equals: user.id } },
      depth: 0,
      limit: 100,
      overrideAccess: true,
      sort: '-updatedAt',
    })

    businesses = res.docs.map((doc: any) => ({
      id: String(doc.id),
      name: doc.name,
      slug: doc.slug,
      status: doc.status || 'active',
      isVerified: Boolean(doc.isVerified),
      totalReviews: Array.isArray(doc.savedReviews) ? doc.savedReviews.length : 0,
      savedReviews: Array.isArray(doc.savedReviews)
        ? doc.savedReviews.map((r: any) => ({
            locale: r.locale,
            review: r.review,
          }))
        : [],
    }))
  } catch (err) {
    console.error('Failed to fetch businesses for bulk reviews page:', err)
  }

  // Resolve matching business id if slug or id passed
  let selectedBusinessId: string | undefined
  if (targetBusiness) {
    const matched = businesses.find(
      (b) => b.id === targetBusiness || b.slug === targetBusiness,
    )
    if (matched) {
      selectedBusinessId = matched.id
    }
  }

  return (
    <BulkReviewImportView
      businesses={businesses}
      selectedBusinessId={selectedBusinessId}
    />
  )
}
