import React from 'react'
import config from '@/payload.config'
import { getContactSettings } from '@/lib/contact'

import { AuthStatusBanner } from '@/components/landing/AuthStatusBanner'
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

export const revalidate = 3600

export default async function HomePage() {
  const [payloadConfig, contactSettings] = await Promise.all([config, getContactSettings()])

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* Authenticated user top bar alert (hydrated client-side for ISR compatibility) */}
      <AuthStatusBanner adminRoute={payloadConfig.routes.admin} />

      {/* 1. Navigation */}
      <Header skipAuth />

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
