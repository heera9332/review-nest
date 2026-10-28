import React from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronRight, CheckCircle2 } from 'lucide-react'
import { ReviewPageMockup } from './ReviewPageMockup'

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
      {/* Background subtle neutral gradient / grid hint */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,#ffffff,#f9fafb_100%)]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Copy & Actions */}
          <div className="lg:col-span-6 xl:col-span-5">
            {/* Pill Announcement / Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-600 shadow-2xs">
              <span className="flex h-1.5 w-1.5 rounded-full bg-indigo-600" />
              <span>Multi-Tenant Review SaaS</span>
              <span className="text-neutral-300">|</span>
              <span className="text-neutral-500">v1.0 Ready</span>
            </div>

            {/* Headline */}
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl sm:leading-[1.15]">
              Make It Easier for Customers to Share Their Experience.
            </h1>

            {/* Supporting Text */}
            <p className="mt-5 text-base text-neutral-600 leading-relaxed sm:text-lg">
              Create a professional review page for your business, share it anywhere, and give
              customers a simple way to leave feedback.
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/signup"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-5 py-2.5 text-sm font-medium text-neutral-700 shadow-2xs transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
              >
                See How It Works
                <ChevronRight className="h-4 w-4 text-neutral-400" />
              </a>
            </div>

            {/* Concise Value Checklist */}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-neutral-500">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Zero client sign-in required</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Direct Google review redirect</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Instant QR code output</span>
              </div>
            </div>
          </div>

          {/* Right Column: Realistic Product UI Mockup */}
          <div className="lg:col-span-6 xl:col-span-7">
            <ReviewPageMockup />
          </div>
        </div>
      </div>
    </section>
  )
}
