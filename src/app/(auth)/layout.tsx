import React from 'react'
import { Inter } from 'next/font/google'
import '@/app/(frontend)/styles.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

export const metadata = {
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
