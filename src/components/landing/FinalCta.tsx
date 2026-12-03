import React from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, ShoppingBag } from 'lucide-react'
import { Reveal } from './Reveal'

export function FinalCta() {
  return (
    <section className="relative overflow-hidden border-t border-neutral-200/70 bg-neutral-950 py-20 text-white md:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 h-72 w-[680px] rounded-full bg-indigo-600/20 blur-3xl"
      />

      <Reveal className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-300">
          Ready in under 5 minutes
        </span>

        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Turn Every Happy Customer into Your Next 5-Star Google Review.
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-base text-neutral-300 sm:text-lg">
          Create your branded ReviewNest page, activate your 1–3★ private feedback shield, and
          share your link or QR standee today.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all duration-150 hover:bg-indigo-500 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
          >
            Get Started Free
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/shop"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900 px-6 py-3 text-sm font-medium text-neutral-200 transition hover:bg-neutral-800 hover:text-white"
          >
            <ShoppingBag className="h-4 w-4 text-indigo-400" />
            Order NFC Standees
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-neutral-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Free starter location
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            14-language review prompts
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Private 1–3★ resolution inbox
          </span>
        </div>
      </Reveal>
    </section>
  )
}
