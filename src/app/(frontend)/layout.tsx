import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './styles.css'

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
  title: 'ReviewNest — Professional Review Pages for Modern Businesses',
  description:
    'Make it easier for customers to share their experience. Create a branded review page for your business, share it anywhere, and direct customers to Google Reviews.',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-white text-neutral-900 antialiased selection:bg-indigo-600 selection:text-white">
        {children}
      </body>
    </html>
  )
}
