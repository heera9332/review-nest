import React, { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Logo } from '@/components/landing/Logo'
import { LoginForm } from '@/components/auth/LoginForm'
import { isGoogleOAuthConfigured } from '@/services/googleOAuthService'
import { Loader2 } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Sign In — ReviewNest',
  description: 'Sign in to access your ReviewNest vendor dashboard.',
}

interface LoginPageProps {
  searchParams: Promise<{
    redirect?: string
    registered?: string
    reset?: string
  }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  // Synchronize with Payload authentication:
  // If user is already logged in (such as an admin in Payload admin panel),
  // immediately redirect them to the destination without asking for credentials again.
  if (user) {
    const destination = params?.redirect || '/dashboard'
    redirect(destination)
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
              <p className="text-xs text-muted-foreground">Loading sign in...</p>
            </div>
          }
        >
          <LoginForm googleEnabled={isGoogleOAuthConfigured()} />
        </Suspense>
      </div>
    </div>
  )
}
