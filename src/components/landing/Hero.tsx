import React from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronRight, ShieldCheck, Languages, QrCode, ShoppingBag } from 'lucide-react'
import { ReviewPageMockup } from './ReviewPageMockup'

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-10 pb-20 md:pt-16 md:pb-28">
      {/* Subtle architectural dot-grid + ambient indigo wash */}
      <div className="absolute inset-0 -z-10 bg-grid-slate opacity-65" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-[440px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-100/70 via-sky-50/60 to-emerald-50/40 blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Copy & Actions */}
          <div className="lg:col-span-6 xl:col-span-5 animate-fade-up">
            {/* Pill Announcement / Real Capability Badge */}
            <Link
              href="#product-preview"
              className="group inline-flex items-center gap-2 rounded-full border border-neutral-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-neutral-700 shadow-2xs backdrop-blur-xs transition hover:border-indigo-200 hover:bg-indigo-50/60"
            >
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Smart 1–3★ Feedback Shield</span>
              <span className="text-neutral-300">•</span>
              <span className="text-indigo-600 font-semibold inline-flex items-center gap-0.5">
                Try live demo
                <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            {/* Headline (exact text preserved for E2E compatibility) */}
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl sm:leading-[1.12]">
              Make It Easier for Customers to Share Their Experience.
            </h1>

            {/* Supporting Text */}
            <p className="mt-5 text-base text-neutral-600 leading-relaxed sm:text-lg">
              Turn every visit into a 5-star Google review. ReviewNest gives your business a
              branded, multi-language review page that routes happy customers straight to Google
              and catches private feedback before it goes public.
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/signup"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all duration-150 hover:bg-indigo-700 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                Create Free Review Page
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/shop"
                className="group inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-medium text-neutral-700 shadow-2xs transition-all duration-150 hover:border-neutral-300 hover:bg-neutral-50 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
              >
                <ShoppingBag className="h-4 w-4 text-indigo-600" />
                Explore NFC Standees
              </Link>
            </div>

            {/* Real Proof Strip */}
            <div className="mt-8 grid grid-cols-1 gap-2.5 border-t border-neutral-200/70 pt-6 sm:grid-cols-3">
              <div className="flex items-center gap-2 text-xs text-neutral-600">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium leading-tight">1–3★ Private Feedback Shield</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-600">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Languages className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium leading-tight">14-Language Review Prompts</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-600">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <QrCode className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium leading-tight">Print QR, NFC &amp; Iframe Embed</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Live Product Sandbox */}
          <div className="lg:col-span-6 xl:col-span-7 animate-fade-up [animation-delay:120ms]">
            <ReviewPageMockup />
          </div>
        </div>
      </div>
    </section>
  )
}
