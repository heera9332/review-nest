import React from 'react'
import Link from 'next/link'
import { Logo } from '@/components/landing/Logo'
import { SignupForm } from '@/components/auth/SignupForm'

export const metadata = {
  title: 'Sign Up — ReviewNest',
  description: 'Create your ReviewNest account and start creating branded review pages.',
}

export default function SignupPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center justify-center">
          <Logo />
        </Link>
        <SignupForm />
      </div>
    </div>
  )
}
