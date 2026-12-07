import React from 'react'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload, type Where } from 'payload'
import config from '@/payload.config'
import {
  ReviewsManagementView,
  type ReviewItem,
  type ReviewBusinessOption,
} from '@/components/reviews/ReviewsManagementView'
import type { PaginationInfo } from '@/components/ui/pagination-controls'
import { isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Internal Customer Feedback — ReviewNest',
  description: 'Review and resolve private customer feedback routed from ratings under 4 stars.',
}

export default async function DashboardReviewsPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard/reviews')
  }

  const resolvedParams = searchParams ? await searchParams : {}
  const page = Math.max(1, parseInt(String(resolvedParams.page || '1'), 10) || 1)
  const limit = Math.max(1, Math.min(50, parseInt(String(resolvedParams.limit || '10'), 10) || 10))
  const searchQuery =
    typeof resolvedParams.q === 'string' ? resolvedParams.q.trim() : ''
  const statusFilter =
    typeof resolvedParams.status === 'string'
      ? resolvedParams.status.toLowerCase()
      : 'all'
  const businessFilter =
    typeof resolvedParams.business === 'string'
      ? resolvedParams.business.trim()
      : 'all'
  const ratingFilter =
    typeof resolvedParams.rating === 'string'
      ? resolvedParams.rating.trim()
      : 'all'

  // Fetch user's businesses for filtering & scoping
  const isAdmin = isStaffUser(user)
  let businesses: ReviewBusinessOption[] = []
  try {
    const bizRes = await payload.find({
      collection: 'businesses',
      where: isAdmin ? undefined : { owner: { equals: user.id } },
      depth: 0,
      limit: 500,
      pagination: false,
      select: {
        name: true,
        slug: true,
      },
      sort: 'name',
      overrideAccess: true,
    })
    businesses = bizRes.docs.map((b) => ({
      id: String(b.id),
      name: b.name,
      slug: b.slug,
    }))
  } catch (err) {
    console.error('Failed to fetch businesses for reviews page:', err)
  }

  const ownedBusinessIds = businesses.map((b) => b.id)

  // Scope reviews to owned businesses for vendors (admin sees all)
  const baseScopeCondition: Where | undefined = isAdmin
    ? undefined
    : {
        business: {
          in: ownedBusinessIds.length > 0 ? ownedBusinessIds : ['__none__'],
        },
      }

  // Overview stats
  let totalReviews = 0
  let newCount = 0
  let resolvedCount = 0
  let avgRating = '0.0'

  try {
    const allRes = await payload.find({
      collection: 'reviews',
      where: baseScopeCondition,
      depth: 0,
      limit: 1000,
      pagination: false,
      select: {
        rating: true,
        status: true,
      },
      overrideAccess: true,
    })

    totalReviews = allRes.docs.length
    newCount = allRes.docs.filter((r) => r.status === 'new').length
    resolvedCount = allRes.docs.filter((r) => r.status === 'resolved').length
    if (totalReviews > 0) {
      const sum = allRes.docs.reduce((acc, r) => acc + (r.rating || 0), 0)
      avgRating = (sum / totalReviews).toFixed(1)
    }
  } catch (err) {
    console.error('Failed to compute review overview stats:', err)
  }

  // Build filtered query
  const conditions: Where[] = []
  if (baseScopeCondition) {
    conditions.push(baseScopeCondition)
  }
  if (businessFilter && businessFilter !== 'all') {
    conditions.push({ business: { equals: businessFilter } })
  }
  if (['new', 'reviewed', 'resolved'].includes(statusFilter)) {
    conditions.push({ status: { equals: statusFilter } })
  }
  const numericRating = Number(ratingFilter)
  if (ratingFilter !== 'all' && Number.isFinite(numericRating) && numericRating >= 1 && numericRating <= 5) {
    conditions.push({ rating: { equals: numericRating } })
  }
  if (searchQuery) {
    conditions.push({
      or: [
        { feedback: { contains: searchQuery } },
        { customerName: { contains: searchQuery } },
        { customerEmail: { contains: searchQuery } },
      ],
    })
  }

  const where: Where | undefined =
    conditions.length === 0
      ? undefined
      : conditions.length === 1
      ? conditions[0]
      : { and: conditions }

  let reviews: ReviewItem[] = []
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
      collection: 'reviews',
      where,
      depth: 1,
      limit,
      page,
      sort: '-createdAt',
      overrideAccess: true,
    })

    pagination = {
      page: res.page || page,
      limit: res.limit || limit,
      totalDocs: res.totalDocs,
      totalPages: Math.max(1, res.totalPages),
      hasPrevPage: res.hasPrevPage,
      hasNextPage: res.hasNextPage,
    }

    reviews = res.docs.map((doc: any) => {
      const bizObj =
        typeof doc.business === 'object' && doc.business !== null ? doc.business : null
      return {
        id: String(doc.id),
        businessId: bizObj ? String(bizObj.id) : String(doc.business),
        businessName: bizObj?.name || 'Business',
        businessSlug: bizObj?.slug || '',
        rating: doc.rating,
        feedback: doc.feedback,
        customerName: doc.customerName || undefined,
        customerEmail: doc.customerEmail || undefined,
        customerPhone: doc.customerPhone || undefined,
        source: doc.source || 'web',
        locale: doc.locale || 'en',
        status: doc.status || 'new',
        ownerNotes: doc.ownerNotes || undefined,
        createdAt: doc.createdAt,
      }
    })
  } catch (err) {
    console.error('Failed to fetch reviews:', err)
  }

  return (
    <ReviewsManagementView
      initialReviews={reviews}
      businesses={businesses}
      pagination={pagination}
      stats={{
        totalReviews,
        newCount,
        resolvedCount,
        avgRating,
      }}
      initialSearchQuery={searchQuery}
      initialStatusFilter={statusFilter}
      initialBusinessFilter={businessFilter}
      initialRatingFilter={ratingFilter}
    />
  )
}
