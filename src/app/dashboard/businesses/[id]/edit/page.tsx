import React from 'react'
import { notFound, redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { BusinessPageForm } from '@/components/businesses/BusinessPageForm'
import type { BusinessFormData } from '@/components/businesses/BusinessFormModal'
import { canVerifyBusiness, isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Edit Business Profile — ReviewNest',
  description: 'Update your review page settings and business information.',
}

export default async function EditBusinessPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect(`/login?redirect=/dashboard/businesses/${id}/edit`)
  }

  let businessDoc
  try {
    businessDoc = await payload.findByID({
      collection: 'businesses',
      id,
      overrideAccess: true,
    })
  } catch (err) {
    console.error('Failed to load business by ID:', err)
  }

  if (!businessDoc) {
    notFound()
  }

  const ownerId =
    typeof businessDoc.owner === 'object' && businessDoc.owner !== null
      ? (businessDoc.owner as { id: string }).id
      : businessDoc.owner

  if (!isStaffUser(user) && String(ownerId) !== String(user.id)) {
    redirect('/dashboard/businesses')
  }

  let logoUrl: string | undefined
  let logoId: string | undefined
  if (businessDoc.logo) {
    if (typeof businessDoc.logo === 'object' && 'url' in businessDoc.logo) {
      logoUrl = (businessDoc.logo as { url?: string }).url || undefined
      logoId = String((businessDoc.logo as { id?: string }).id || '')
    } else if (typeof businessDoc.logo === 'string') {
      logoId = businessDoc.logo
    }
  }

  let bannerUrl: string | undefined
  let bannerId: string | undefined
  if (businessDoc.banner) {
    if (typeof businessDoc.banner === 'object' && 'url' in businessDoc.banner) {
      bannerUrl = (businessDoc.banner as { url?: string }).url || undefined
      bannerId = String((businessDoc.banner as { id?: string }).id || '')
    } else if (typeof businessDoc.banner === 'string') {
      bannerId = businessDoc.banner
    }
  }

  const initialData: BusinessFormData = {
    id: String(businessDoc.id),
    name: businessDoc.name,
    slug: businessDoc.slug,
    category: businessDoc.category || undefined,
    status: businessDoc.status || 'active',
    isVerified: Boolean(businessDoc.isVerified),
    description: businessDoc.description || undefined,
    email: businessDoc.email || undefined,
    phone: businessDoc.phone || undefined,
    website: businessDoc.website || undefined,
    googleReviewUrl: businessDoc.googleReviewUrl || undefined,
    address: businessDoc.address || undefined,
    settings: businessDoc.settings || undefined,
    savedReviews: businessDoc.savedReviews || undefined,
    logo: logoId,
    logoUrl,
    banner: bannerId,
    bannerUrl,
    updatedAt: businessDoc.updatedAt,
  }

  return (
    <BusinessPageForm
      initialData={initialData}
      isEditing={true}
      isAdmin={isStaffUser(user)}
      canVerify={canVerifyBusiness(user)}
    />
  )
}
