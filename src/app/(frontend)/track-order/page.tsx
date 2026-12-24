import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { PackageSearch, Loader2 } from 'lucide-react'
import { Header } from '@/components/landing/Header'
import { Footer } from '@/components/landing/Footer'
import { FloatingWhatsAppSupport } from '@/components/landing/FloatingWhatsAppSupport'
import { OrderTracker } from '@/components/shop/OrderTracker'
import { getContactSettings, resolveSupportWhatsApp } from '@/lib/contact'

export const metadata: Metadata = {
  title: 'Track Your Order — ReviewNest Store',
  description:
    'Trace your ReviewNest NFC standee and QR kit order in real time with DTDC shipment tracking.',
}

export default async function TrackOrderPage() {
  const contactSettings = await getContactSettings()
  const supportWhatsapp = resolveSupportWhatsApp(contactSettings)

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <Header skipAuth />

      <main className="flex-grow">
        {/* Hero */}
        <section className="border-b border-neutral-200/80 bg-neutral-50/60 py-12 sm:py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
              <PackageSearch className="h-3.5 w-3.5" />
              Live Shipment Tracking
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">
              Track Your Order
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-base">
              Enter your ReviewNest Order Number or DTDC Consignment / AWB Number below to trace
              live pickup, transit, and delivery updates.
            </p>
          </div>
        </section>

        {/* Tracker Widget */}
        <section className="py-10 sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Suspense
              fallback={
                <div className="mx-auto flex max-w-4xl items-center justify-center rounded-2xl border border-neutral-200 bg-white p-12 text-sm text-neutral-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                  Loading order tracker...
                </div>
              }
            >
              <OrderTracker supportWhatsapp={supportWhatsapp} />
            </Suspense>
          </div>
        </section>
      </main>

      <Footer contactSettings={contactSettings} />
      <FloatingWhatsAppSupport contactSettings={contactSettings} />
    </div>
  )
}
