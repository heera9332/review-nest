import { headers as getHeaders } from 'next/headers.js'
import Link from 'next/link'
import { getPayload } from 'payload'
import React from 'react'
import config from '@/payload.config'
import { getContactSettings } from '@/lib/contact'

import { Header } from '@/components/landing/Header'
import { Hero } from '@/components/landing/Hero'
import { ValueProposition } from '@/components/landing/ValueProposition'
import { Features } from '@/components/landing/Features'
import { HowItWorks } from '@/components/landing/HowItWorks'
import { ProductPreview } from '@/components/landing/ProductPreview'
import { Pricing } from '@/components/landing/Pricing'
import { Faq } from '@/components/landing/Faq'
import { FinalCta } from '@/components/landing/FinalCta'
import { Footer } from '@/components/landing/Footer'
import { FloatingWhatsAppSupport } from '@/components/landing/FloatingWhatsAppSupport'

export default async function HomePage() {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })
  const contactSettings = await getContactSettings()

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* Authenticated user top bar alert (if logged in) */}
      {user && (
        <aside
          aria-label="Account status"
          className="border-b border-indigo-100 bg-indigo-50/90 px-4 py-2 text-center text-xs text-indigo-900"
        >
          <span>Signed in as <strong>{user.email}</strong>. </span>
          <Link
            href={payloadConfig.routes.admin}
            className="font-semibold underline hover:text-indigo-700 ml-1"
          >
            Go to Admin Dashboard &rarr;
          </Link>
        </aside>
      )}

      {/* 1. Navigation */}
      <Header />

      <main className="flex-grow">
        {/* 2. Hero Section */}
        <Hero />

        {/* 3. Trust / Value Proposition */}
        <ValueProposition />

        {/* 4. Features */}
        <Features />

        {/* 5. How It Works */}
        <HowItWorks />

        {/* 6. Product Preview */}
        <ProductPreview />

        {/* 7. Pricing */}
        <Pricing />

        {/* 8. FAQ */}
        <Faq />

        {/* 9. Final CTA */}
        <FinalCta />
      </main>

      {/* 10. Footer */}
      <Footer contactSettings={contactSettings} />

      {/* Floating WhatsApp Support */}
      <FloatingWhatsAppSupport contactSettings={contactSettings} />
    </div>
  )
}
