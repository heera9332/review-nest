import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import '@/app/(frontend)/styles.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export const metadata: Metadata = {
  title: 'Authentication — ReviewNest',
  description: 'Sign in, register, or manage your ReviewNest vendor account.',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-muted/40 text-foreground antialiased selection:bg-indigo-600 selection:text-white">
        {children}
      </body>
    </html>
  )
}
