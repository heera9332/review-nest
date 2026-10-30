import React, { Suspense } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/landing/Logo'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'

export const metadata = {
  title: 'Reset Password — ReviewNest',
  description: 'Enter a new password for your ReviewNest account.',
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center justify-center">
          <Logo />
        </Link>
        <Suspense fallback={<div className="h-64 rounded-xl border bg-card animate-pulse" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  )
}
