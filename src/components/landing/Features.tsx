import React from 'react'
import { Layout, Send, Settings, Building2, Code2, ShieldCheck, CheckCircle } from 'lucide-react'
import { FEATURES } from './data'

const FEATURE_ICONS = {
  Layout,
  Send,
  Settings,
  Building2,
  Code2,
  ShieldCheck,
}

export function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-16 py-20 md:py-28 bg-white border-t border-neutral-200/60"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-700">
            Features &amp; Capabilities
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Built for Businesses, Agencies, and Modern Teams
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Purpose-built tools to simplify customer feedback acquisition without bloat or friction.
          </p>
        </div>

        {/* Feature Grid: 3 columns on large screens, 2 on tablet, 1 on mobile */}
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = FEATURE_ICONS[feature.iconName]
            return (
              <div
                key={feature.title}
                className="group relative flex flex-col justify-between rounded-xl border border-neutral-200/80 bg-white p-6 shadow-xs transition-all duration-150 hover:border-neutral-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-neutral-50 border border-neutral-200/70 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-base font-semibold text-neutral-900">{feature.title}</h3>
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-1.5 text-xs font-medium text-indigo-600 pt-4 border-t border-neutral-100">
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Production ready</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
