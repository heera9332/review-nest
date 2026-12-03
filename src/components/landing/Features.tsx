'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  ShieldAlert,
  Languages,
  QrCode,
  Code2,
  Building2,
  BarChart3,
  Copy,
  Check,
  ArrowUpRight,
} from 'lucide-react'
import { FEATURES } from './data'
import { Reveal } from './Reveal'

const FEATURE_ICONS = {
  ShieldAlert,
  Languages,
  QrCode,
  Code2,
  Building2,
  BarChart3,
}

const SAMPLE_IFRAME = `<iframe src="https://reviewnest.app/embed/apex-physio" width="100%" height="620" style="border:0;border-radius:16px"></iframe>`

export function Features() {
  const [copiedEmbed, setCopiedEmbed] = useState(false)

  const handleCopyEmbed = () => {
    navigator.clipboard?.writeText?.(SAMPLE_IFRAME).catch(() => {})
    setCopiedEmbed(true)
    setTimeout(() => setCopiedEmbed(false), 2000)
  }

  return (
    <section
      id="features"
      className="scroll-mt-16 py-20 md:py-28 bg-white border-t border-neutral-200/60"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700">
            Platform Capabilities
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Every Tool Needed to Capture, Protect &amp; Measure Reviews
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Designed around real storefront and agency workflows—from counter QR standees to
            private issue resolution.
          </p>
        </Reveal>

        {/* Feature Grid */}
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, idx) => {
            const Icon = FEATURE_ICONS[feature.iconName]
            const isEmbed = feature.id === 'embed'
            const isHardware = feature.id === 'qr-nfc'

            return (
              <Reveal key={feature.id} delayMs={idx * 65} className="h-full">
                <div className="group relative flex h-full flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 transition-colors duration-200 group-hover:bg-indigo-600 group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-neutral-50 border border-neutral-200/80 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                        {feature.badge}
                      </span>
                    </div>

                    <h3 className="mt-5 text-base font-semibold text-neutral-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-2 pt-4 border-t border-neutral-100 text-xs">
                    <span className="font-medium text-indigo-700 truncate">{feature.detail}</span>

                    {isEmbed && (
                      <button
                        type="button"
                        onClick={handleCopyEmbed}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-semibold text-neutral-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
                      >
                        {copiedEmbed ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy HTML</span>
                          </>
                        )}
                      </button>
                    )}

                    {isHardware && (
                      <Link
                        href="/shop"
                        className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-neutral-700 hover:text-indigo-600 transition-colors"
                      >
                        <span>Shop</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
