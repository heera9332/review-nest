import React from 'react'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { BusinessPageForm } from '@/components/businesses/BusinessPageForm'
import { toCategoryOption, type CategoryOption } from '@/lib/categories'
import { canVerifyBusiness, isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Create Business Review Page — ReviewNest',
  description: 'Set up a new public review page and Google review destination.',
}

export default async function NewBusinessPage() {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard/businesses/new')
  }

  let categories: CategoryOption[] = []
  try {
    const categoriesRes = await payload.find({
      collection: 'categories',
      sort: 'order',
      limit: 500,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    categories = categoriesRes.docs
      .map((c) => toCategoryOption(c))
      .filter((c): c is CategoryOption => c !== null)
  } catch (err) {
    console.error('Failed to load categories in NewBusinessPage:', err)
  }

  return (
    <BusinessPageForm
      initialData={null}
      categories={categories}
      isEditing={false}
      isAdmin={isStaffUser(user)}
      canVerify={canVerifyBusiness(user)}
    />
  )
}
