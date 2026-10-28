import React from 'react'
import { ArrowRight, UserPlus, Sliders, Share2 } from 'lucide-react'
import { HOW_IT_WORKS_STEPS } from './data'

const STEP_ICONS = [UserPlus, Sliders, Share2]

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-t border-neutral-200/70 bg-neutral-50/80 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 shadow-2xs">
            Simple 3-Step Flow
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            How ReviewNest Works
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            From setup to your first customer review in less than five minutes.
          </p>
        </div>

        {/* Steps container */}
        <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6 relative">
          {HOW_IT_WORKS_STEPS.map((item, index) => {
            const Icon = STEP_ICONS[index]
            return (
              <div
                key={item.step}
                className="relative flex flex-col rounded-xl border border-neutral-200/90 bg-white p-7 shadow-xs transition hover:border-neutral-300 hover:shadow-sm"
              >
                {/* Step indicator header */}
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-semibold text-white shadow-2xs">
                    {item.step}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-neutral-100 text-neutral-600">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                {/* Step content */}
                <h3 className="mt-6 text-lg font-semibold text-neutral-900">{item.title}</h3>
                <p className="mt-2.5 text-sm text-neutral-600 leading-relaxed flex-grow">
                  {item.description}
                </p>

                {/* Sub-detail tag */}
                <div className="mt-6 pt-4 border-t border-neutral-100 flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>{item.highlight}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
