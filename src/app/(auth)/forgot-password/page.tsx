import React from 'react'
import Link from 'next/link'
import { Logo } from '@/components/landing/Logo'
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'

export const metadata = {
  title: 'Forgot Password — ReviewNest',
  description: 'Reset your ReviewNest account password.',
}

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center justify-center">
          <Logo />
        </Link>
        <ForgotPasswordForm />
      </div>
    </div>
  )
}
