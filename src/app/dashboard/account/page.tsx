import React from 'react'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload, type Where } from 'payload'
import config from '@/payload.config'
import { AccountView } from './AccountView'
import { isStaffUser } from '@/lib/roles'
import { formatGoogleConnectionStatus } from '@/services/googleOAuthService'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'My Account — ReviewNest',
  description: 'Manage your profile details and update your account password.',
}

export default async function AccountPage() {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard/account')
  }

  // Count businesses associated with workspace
  let businessCount = 0
  try {
    const where: Where | undefined =
      isStaffUser(user) ? undefined : { owner: { equals: user.id } }
    const businessesRes = await payload.count({
      collection: 'businesses',
      where,
      overrideAccess: true,
    })
    businessCount = businessesRes.totalDocs
  } catch (err) {
    console.error('Failed to count businesses for account page:', err)
  }

  const googleConnection = formatGoogleConnectionStatus(
    user as unknown as Record<string, unknown>,
  )

  return (
    <AccountView
      user={{
        id: String(user.id),
        email: user.email,
        name: (user as { name?: string | null }).name || null,
        role: user.role || 'vendor',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }}
      businessCount={businessCount}
      googleConnection={googleConnection}
    />
  )
}
