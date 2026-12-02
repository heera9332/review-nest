'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'

interface AuthStatusBannerProps {
  adminRoute?: string
}

export function AuthStatusBanner({ adminRoute = '/admin' }: AuthStatusBannerProps) {
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/users/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.email) {
          setUserEmail(data.user.email)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  if (!userEmail) return null

  return (
    <aside
      aria-label="Account status"
      className="border-b border-indigo-100 bg-indigo-50/90 px-4 py-2 text-center text-xs text-indigo-900"
    >
      <span>
        Signed in as <strong>{userEmail}</strong>.{' '}
      </span>
      <Link href={adminRoute} className="ml-1 font-semibold underline hover:text-indigo-700">
        Go to Admin Dashboard &rarr;
      </Link>
    </aside>
  )
}
