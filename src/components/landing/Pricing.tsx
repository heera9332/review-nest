import React from 'react'
import Link from 'next/link'
import { Check, Info, Sparkles } from 'lucide-react'
import { PRICING_PLANS } from './data'

export function Pricing() {
  return (
    <section
      id="pricing"
      className="scroll-mt-16 border-t border-neutral-200/70 bg-neutral-50/70 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 shadow-2xs">
            Transparent &amp; Flexible
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Configurable Plans for Any Stage
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Choose the tier that matches your business footprint. Tier configurations are modular
            and ready to scale.
          </p>

          {/* Transparent Placeholder Notice */}
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-amber-50/80 px-3 py-1.5 text-xs text-amber-800 border border-amber-200/70">
            <Info className="h-3.5 w-3.5 flex-shrink-0" />
            <span>
              Plan tiers and limits below represent current architectural placeholders while billing
              options are finalized.
            </span>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-3 items-stretch">
          {PRICING_PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col justify-between rounded-xl border bg-white p-7 shadow-xs transition duration-150 ${
                plan.isPopular
                  ? 'border-indigo-600 ring-1 ring-indigo-600 shadow-md'
                  : 'border-neutral-200/90 hover:border-neutral-300'
              }`}
            >
              {/* Popular Badge */}
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white shadow-xs">
                  {plan.badge}
                </div>
              )}

              <div>
                {/* Plan Header */}
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-neutral-900">{plan.name}</h3>
                  <span className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                    Tier
                  </span>
                </div>

                <p className="mt-2 text-xs text-neutral-500 leading-relaxed min-h-[36px]">
                  {plan.tagline}
                </p>

                {/* Price Display Placeholder */}
                <div className="mt-5 rounded-lg bg-neutral-50 p-3 text-center border border-neutral-100">
                  <span className="text-sm font-semibold text-neutral-800">{plan.statusNote}</span>
                </div>

                {/* Feature List */}
                <div className="mt-6 border-t border-neutral-100 pt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    What's included
                  </p>
                  <ul className="mt-3.5 space-y-2.5 text-xs text-neutral-700">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 flex-shrink-0 text-emerald-600 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Card Action */}
              <div className="mt-8 pt-4">
                <Link
                  href={plan.ctaHref}
                  className={`w-full text-center block rounded-lg px-4 py-2.5 text-sm font-semibold shadow-xs transition ${
                    plan.isPopular
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                  }`}
                >
                  {plan.ctaText}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
