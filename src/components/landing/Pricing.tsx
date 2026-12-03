'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Check, ArrowRight } from 'lucide-react'
import { PRICING_PLANS } from './data'
import { Reveal } from './Reveal'

export function Pricing() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual')

  return (
    <section
      id="pricing"
      className="scroll-mt-16 border-t border-neutral-200/70 bg-white py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-700">
            Simple, Transparent Plans
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Start Free, Scale Across Every Location
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Launch your first review destination in minutes with zero credit card required.
          </p>

          {/* Interactive Monthly / Annual Switcher */}
          <div className="mt-7 inline-flex items-center rounded-full border border-neutral-200 bg-neutral-100/80 p-1">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
                billingCycle === 'annual'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <span>Annual</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Save 20%
              </span>
            </button>
          </div>
        </Reveal>

        {/* Pricing Cards Grid */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-3 items-stretch">
          {PRICING_PLANS.map((plan, idx) => {
            const displayPrice =
              billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice

            return (
              <Reveal key={plan.name} delayMs={idx * 80} className="h-full">
                <div
                  className={`relative flex h-full flex-col justify-between rounded-2xl border bg-white p-7 transition-all duration-200 hover:-translate-y-1 ${
                    plan.isPopular
                      ? 'border-indigo-600 ring-1 ring-indigo-600 shadow-xl shadow-indigo-950/8'
                      : 'border-neutral-200/90 shadow-xs hover:border-neutral-300 hover:shadow-md'
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white shadow-xs">
                      {plan.badge}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-neutral-900">{plan.name}</h3>
                      {plan.isPopular && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          Recommended
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-neutral-500 leading-relaxed min-h-[36px]">
                      {plan.tagline}
                    </p>

                    {/* Animated Price Display */}
                    <div className="mt-5 rounded-xl bg-neutral-50/90 p-4 border border-neutral-100">
                      <div className="flex items-baseline gap-1.5">
                        <span
                          key={`${plan.name}-${billingCycle}`}
                          className="animate-panel-enter text-3xl font-bold tracking-tight text-neutral-900"
                        >
                          {displayPrice}
                        </span>
                        <span className="text-xs font-medium text-neutral-500">
                          {displayPrice === '₹0' ? '/ forever' : '/ month'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-neutral-500">
                        {plan.periodNote}
                      </p>
                    </div>

                    {/* Feature List */}
                    <div className="mt-6 border-t border-neutral-100 pt-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        Included features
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
                      className={`group flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs transition-all duration-150 ${
                        plan.isPopular
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : 'border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 hover:border-neutral-300'
                      }`}
                    >
                      <span>{plan.ctaText}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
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
