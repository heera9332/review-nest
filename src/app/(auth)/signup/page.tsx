import React, { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Logo } from '@/components/landing/Logo'
import { SignupForm } from '@/components/auth/SignupForm'
import { isGoogleOAuthConfigured } from '@/services/googleOAuthService'
import { Loader2 } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Sign Up — ReviewNest',
  description: 'Create your ReviewNest account and start creating branded review pages.',
}

export default async function SignupPage() {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (user) {
    redirect('/dashboard')
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center justify-center">
          <Logo />
        </Link>
        <Suspense
          fallback={
            <div className="flex flex-col items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mb-2" />
              <p className="text-xs text-muted-foreground">Loading sign up...</p>
            </div>
          }
        >
          <SignupForm googleEnabled={isGoogleOAuthConfigured()} />
        </Suspense>
      </div>
    </div>
  )
}
