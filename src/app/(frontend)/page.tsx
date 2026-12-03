import React from 'react'
import config from '@/payload.config'
import { getContactSettings } from '@/lib/contact'
import { getPublishedProducts } from '@/lib/shop'

import { AuthStatusBanner } from '@/components/landing/AuthStatusBanner'
import { Header } from '@/components/landing/Header'
import { Hero } from '@/components/landing/Hero'
import { ValueProposition } from '@/components/landing/ValueProposition'
import { Features } from '@/components/landing/Features'
import { HowItWorks } from '@/components/landing/HowItWorks'
import { ProductPreview } from '@/components/landing/ProductPreview'
import { HardwareShowcase } from '@/components/landing/HardwareShowcase'
import { Pricing } from '@/components/landing/Pricing'
import { Faq } from '@/components/landing/Faq'
import { FinalCta } from '@/components/landing/FinalCta'
import { Footer } from '@/components/landing/Footer'
import { FloatingWhatsAppSupport } from '@/components/landing/FloatingWhatsAppSupport'

export const revalidate = 3600

export default async function HomePage() {
  const [payloadConfig, contactSettings, products] = await Promise.all([
    config,
    getContactSettings(),
    getPublishedProducts(),
  ])

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* Authenticated user top bar alert (hydrated client-side for ISR compatibility) */}
      <AuthStatusBanner adminRoute={payloadConfig.routes.admin} />

      {/* 1. Navigation */}
      <Header skipAuth />

      <main className="flex-grow">
        {/* 2. Hero & Interactive Review Sandbox */}
        <Hero />

        {/* 3. Real Conversion Pillars */}
        <ValueProposition />

        {/* 4. Features & Capabilities */}
        <Features />

        {/* 5. Interactive How It Works */}
        <HowItWorks />

        {/* 6. Interactive Dashboard Workspace Preview */}
        <ProductPreview />

        {/* 7. Physical NFC Standees & QR Hardware Store */}
        <HardwareShowcase products={products} />

        {/* 8. Pricing */}
        <Pricing />

        {/* 9. FAQ */}
        <Faq />

        {/* 10. Final CTA */}
        <FinalCta />
      </main>

      {/* 11. Footer */}
      <Footer contactSettings={contactSettings} />

      {/* Floating WhatsApp Support */}
      <FloatingWhatsAppSupport contactSettings={contactSettings} />
    </div>
  )
}
