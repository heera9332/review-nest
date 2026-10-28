import React from 'react'
import { Share2, Palette, SlidersHorizontal } from 'lucide-react'
import { VALUE_BENEFITS } from './data'

const ICONS = {
  Share2,
  Palette,
  SlidersHorizontal,
}

export function ValueProposition() {
  return (
    <section className="border-t border-neutral-200/70 bg-neutral-50/70 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Core Value
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
            One Simple Place for Your Business Reviews
          </h2>
          <p className="mt-3 text-sm text-neutral-600 sm:text-base">
            Everything your business needs to streamline customer review collection and build a
            consistent reputation online.
          </p>
        </div>

        {/* 3 Value Pillars */}
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE_BENEFITS.map((item) => {
            const Icon = ICONS[item.iconName]
            return (
              <div
                key={item.title}
                className="group relative rounded-xl border border-neutral-200/90 bg-white p-6 shadow-xs transition duration-150 hover:border-neutral-300 hover:shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-neutral-900">{item.title}</h3>
                <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{item.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
