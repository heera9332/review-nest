'use client'

import React, { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { FAQ_ITEMS } from './data'
import { Reveal } from './Reveal'

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const toggleItem = (index: number) => {
    setOpenIndex(openIndex === index ? null : index)
  }

  return (
    <section
      id="faq"
      className="scroll-mt-16 py-20 md:py-28 bg-neutral-50/60 border-t border-neutral-200/70"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <Reveal className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 shadow-2xs">
            Frequently Asked Questions
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Answers About How ReviewNest Works
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Everything you need to know about rating routing, multi-language prompts, NFC kits,
            and multi-location workspaces.
          </p>
        </Reveal>

        {/* Smooth CSS-Animated Accordion List */}
        <Reveal delayMs={90}>
          <div className="mt-12 divide-y divide-neutral-200/90 rounded-2xl border border-neutral-200/90 bg-white px-5 sm:px-8 shadow-xs">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index
              return (
                <div key={item.question} className="py-5">
                  <button
                    type="button"
                    onClick={() => toggleItem(index)}
                    className="flex w-full items-center justify-between text-left text-base font-medium text-neutral-900 transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 rounded cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span className="pr-4">{item.question}</span>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                        isOpen ? 'bg-indigo-50 text-indigo-600' : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  <div className="accordion-content" data-open={isOpen ? 'true' : 'false'}>
                    <div className="accordion-inner">
                      <p className="pt-3 pr-8 text-sm text-neutral-600 leading-relaxed">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
