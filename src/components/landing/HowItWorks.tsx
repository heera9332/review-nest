'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { UserPlus, Sliders, Share2, ArrowRight, CheckCircle2 } from 'lucide-react'
import { HOW_IT_WORKS_STEPS } from './data'
import { Reveal } from './Reveal'

const STEP_ICONS = [UserPlus, Sliders, Share2]

export function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0)
  const current = HOW_IT_WORKS_STEPS[activeStep]

  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-t border-neutral-200/70 bg-neutral-50/80 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 shadow-2xs">
            Interactive 3-Step Workflow
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            How ReviewNest Works
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Click any step below to see how your business goes from sign-up to verified reviews in
            under five minutes.
          </p>
        </Reveal>

        {/* Interactive Steps Container */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3 relative">
          {HOW_IT_WORKS_STEPS.map((item, index) => {
            const Icon = STEP_ICONS[index]
            const isActive = activeStep === index
            return (
              <Reveal key={item.step} delayMs={index * 80} className="h-full">
                <button
                  type="button"
                  onClick={() => setActiveStep(index)}
                  className={`relative flex h-full w-full flex-col rounded-2xl border p-7 text-left transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'border-indigo-500 bg-white shadow-lg shadow-indigo-950/5 ring-1 ring-indigo-500/30 -translate-y-1'
                      : 'border-neutral-200/90 bg-white/80 shadow-xs hover:border-neutral-300 hover:bg-white'
                  }`}
                >
                  {/* Step indicator header */}
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-semibold shadow-2xs transition-colors duration-200 ${
                        isActive ? 'bg-indigo-600 text-white' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {item.step}
                    </span>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-200 ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-600'
                          : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Step content */}
                  <h3 className="mt-6 text-lg font-semibold text-neutral-900">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-neutral-600 leading-relaxed flex-grow">
                    {item.description}
                  </p>

                  {/* Sub-detail tag */}
                  <div className="mt-6 w-full pt-4 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs font-medium">
                    <span className="flex items-center gap-1.5 text-neutral-600">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-300'
                        }`}
                      />
                      {item.highlight}
                    </span>
                    <span className="text-indigo-600 font-semibold">
                      {isActive ? 'Selected' : 'Inspect →'}
                    </span>
                  </div>
                </button>
              </Reveal>
            )
          })}
        </div>

        {/* Live Stage Output Strip */}
        <Reveal delayMs={150}>
          <div
            key={current.step}
            className="animate-panel-enter mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200/70 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:px-7"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Step {current.step} Output
                  </span>
                  <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[11px] text-neutral-600">
                    /{current.sampleSlug}
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-semibold text-neutral-900">
                  {current.previewTitle}
                </p>
                <p className="text-xs text-neutral-600">{current.previewDetail}</p>
              </div>
            </div>

            <Link
              href="/signup"
              className="group inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
            >
              <span>Try Step {current.step} Now</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
