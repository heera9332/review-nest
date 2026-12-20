import React from 'react'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload, type Where } from 'payload'
import config from '@/payload.config'
import { DashboardClientView, BusinessItem } from './DashboardClientView'
import type { PaginationInfo } from '@/components/ui/pagination-controls'
import { serializeCategoryReference } from '@/lib/categories'
import { canVerifyBusiness, isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard')
  }

  const resolvedParams = searchParams ? await searchParams : {}
  const page = Math.max(1, parseInt(String(resolvedParams.page || '1'), 10) || 1)
  const limit = Math.max(1, Math.min(50, parseInt(String(resolvedParams.limit || '5'), 10) || 5))
  const searchQuery =
    typeof resolvedParams.q === 'string'
      ? resolvedParams.q.trim()
      : typeof resolvedParams.search === 'string'
      ? resolvedParams.search.trim()
      : ''
  const statusFilter =
    typeof resolvedParams.status === 'string'
      ? resolvedParams.status.toLowerCase()
      : 'all'

  // Ownership condition: isolated to current vendor unless admin or employee
  const ownerCondition: Where | undefined =
    isStaffUser(user) ? undefined : { owner: { equals: user.id } }

  // 1. Lightweight overview query for top KPI cards across all vendor's businesses
  let totalBusinesses = 0
  let activeCount = 0
  let googleConnectedCount = 0
  let totalViews = 0
  let totalGoogleClicks = 0
  let totalQrScans = 0

  try {
    const allStatsRes = await payload.find({
      collection: 'businesses',
      where: ownerCondition,
      depth: 0,
      limit: 1000,
      pagination: false,
      select: {
        stats: true,
        status: true,
        googleReviewUrl: true,
      },
      overrideAccess: true,
    })

    const allDocs = allStatsRes.docs
    totalBusinesses = allDocs.length
    activeCount = allDocs.filter((b) => b.status === 'active').length
    googleConnectedCount = allDocs.filter((b) => Boolean(b.googleReviewUrl)).length
    totalViews = allDocs.reduce((acc, b) => acc + (b.stats?.views || 0), 0)
    totalGoogleClicks = allDocs.reduce((acc, b) => acc + (b.stats?.googleClicks || 0), 0)
    totalQrScans = allDocs.reduce((acc, b) => acc + (b.stats?.qrScans || 0), 0)
  } catch (err) {
    console.error('Failed to query overview stats in DashboardPage:', err)
  }

  const avgConversionRate =
    totalViews > 0 ? Math.round((totalGoogleClicks / totalViews) * 100) : 0

  // 2. Query only the requested page of businesses (do not load complete results at a time)
  const filterConditions: Where[] = []
  if (ownerCondition) {
    filterConditions.push(ownerCondition)
  }

  if (searchQuery) {
    let matchingCategoryIds: string[] = []
    try {
      const catRes = await payload.find({
        collection: 'categories',
        where: {
          or: [
            { name: { contains: searchQuery } },
            { slug: { contains: searchQuery } },
          ],
        },
        depth: 0,
        limit: 100,
        overrideAccess: true,
      })
      matchingCategoryIds = catRes.docs.map((c) => String(c.id))
    } catch {
      // ignore category lookup errors
    }

    filterConditions.push({
      or: [
        { name: { contains: searchQuery } },
        { slug: { contains: searchQuery } },
        ...(matchingCategoryIds.length > 0
          ? [{ category: { in: matchingCategoryIds } }]
          : []),
      ],
    })
  }

  if (statusFilter === 'active') {
    filterConditions.push({ status: { equals: 'active' } })
  } else if (statusFilter === 'inactive') {
    filterConditions.push({ status: { not_equals: 'active' } })
  }

  const where: Where | undefined =
    filterConditions.length === 0
      ? undefined
      : filterConditions.length === 1
      ? filterConditions[0]
      : { and: filterConditions }

  let businesses: BusinessItem[] = []
  let pagination: PaginationInfo = {
    page,
    limit,
    totalDocs: 0,
    totalPages: 1,
    hasPrevPage: false,
    hasNextPage: false,
  }

  try {
    const res = await payload.find({
      collection: 'businesses',
      where,
      depth: 1,
      limit,
      page,
      overrideAccess: true,
      sort: '-createdAt',
    })

    pagination = {
      page: res.page || page,
      limit: res.limit || limit,
      totalDocs: res.totalDocs,
      totalPages: Math.max(1, res.totalPages),
      hasPrevPage: res.hasPrevPage,
      hasNextPage: res.hasNextPage,
    }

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
        category: serializeCategoryReference(doc.category),
        slug: doc.slug,
        status: doc.status || 'active',
        isVerified: Boolean(doc.isVerified),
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
              internalReviews: doc.stats.internalReviews ?? 0,
              lastVisitedAt: doc.stats.lastVisitedAt || null,
            }
          : { views: 0, googleClicks: 0, qrScans: 0, internalReviews: 0, lastVisitedAt: null },
        logoUrl,
        bannerUrl,
        updatedAt: doc.updatedAt,
      }
    })
  } catch (err) {
    console.error('Failed to fetch paginated businesses in DashboardPage:', err)
  }

  return (
    <DashboardClientView
      initialBusinesses={businesses}
      pagination={pagination}
      isAdmin={isStaffUser(user)}
      canVerify={canVerifyBusiness(user)}
      stats={{
        totalViews,
        totalGoogleClicks,
        totalQrScans,
        totalBusinesses,
        activeCount,
        googleConnectedCount,
        avgConversionRate,
      }}
      initialSearchQuery={searchQuery}
      initialStatusFilter={statusFilter}
    />
  )
}
