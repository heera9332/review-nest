'use client'

import React, { useState } from 'react'
import {
  ExternalLink,
  Lock,
  Star,
  CheckCircle2,
  Copy,
  Check,
  TrendingUp,
  RefreshCw,
  ShieldAlert,
  Send,
  Sparkles,
  Globe,
} from 'lucide-react'
import { getPublicDisplayHost } from '@/lib/site-url'
import { SANDBOX_BUSINESSES } from './data'

export function ReviewPageMockup() {
  const [businessIndex, setBusinessIndex] = useState(0)
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [localeIndex, setLocaleIndex] = useState(0)
  const [promptIndex, setPromptIndex] = useState(0)
  const [customText, setCustomText] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [googleSimulated, setGoogleSimulated] = useState(false)

  // Private feedback mode (1-3 stars)
  const [privateNote, setPrivateNote] = useState(
    'Wait time at the front desk was slightly longer than expected during peak hours.',
  )
  const [privateSubmitted, setPrivateSubmitted] = useState(false)
  const [liveClicks, setLiveClicks] = useState<Record<string, number>>({})
  const [lastEventLabel, setLastEventLabel] = useState('Ready — tap stars to test routing')

  const business = SANDBOX_BUSINESSES[businessIndex]
  const activePromptGroup = business.prompts[localeIndex] || business.prompts[0]
  const activePrompt =
    activePromptGroup.reviews[promptIndex % activePromptGroup.reviews.length] || ''
  const displayedReviewText = customText !== null ? customText : activePrompt
  const effectiveRating = hoverRating ?? rating
  const isPrivateMode = rating < 4

  const displayGoogleClicks = business.googleClicks + (liveClicks[business.id] ?? 0)

  const handleSelectBusiness = (idx: number) => {
    setBusinessIndex(idx)
    setLocaleIndex(0)
    setPromptIndex(0)
    setCustomText(null)
    setCopied(false)
    setGoogleSimulated(false)
    setPrivateSubmitted(false)
    setRating(5)
    setLastEventLabel(`Switched preview → /${SANDBOX_BUSINESSES[idx].slug}`)
  }

  const handleStarClick = (star: number) => {
    setRating(star)
    setPrivateSubmitted(false)
    setGoogleSimulated(false)
    if (star < 4) {
      setLastEventLabel(`${star}★ → Routed to Private Inbox`)
    } else {
      setLastEventLabel(`${star}★ → Prompt + Google Redirect`)
    }
  }

  const handleLocaleChange = (idx: number) => {
    setLocaleIndex(idx)
    setPromptIndex(0)
    setCustomText(null)
    setLastEventLabel(`Language → ${business.prompts[idx].localeLabel}`)
  }

  const handleShufflePrompt = () => {
    setPromptIndex((prev) => (prev + 1) % activePromptGroup.reviews.length)
    setCustomText(null)
    setLastEventLabel('Rotated unseen session prompt')
  }

  const handleGoogleFlow = () => {
    navigator.clipboard?.writeText?.(displayedReviewText).catch(() => {})
    setCopied(true)
    setGoogleSimulated(true)
    setLiveClicks((prev) => ({
      ...prev,
      [business.id]: (prev[business.id] ?? 0) + 1,
    }))
    setLastEventLabel('Copied text & tracked Google click (+1)')
    setTimeout(() => setCopied(false), 2200)
  }

  const handlePrivateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPrivateSubmitted(true)
    setLastEventLabel('Private feedback saved • Shielded from Google')
  }

  return (
    <div className="relative mx-auto w-full max-w-2xl lg:max-w-none">
      {/* Interactive Preset Switcher above browser frame */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-neutral-200/90 bg-white/90 p-1 shadow-2xs backdrop-blur-xs">
          {SANDBOX_BUSINESSES.map((item, idx) => {
            const active = idx === businessIndex
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectBusiness(idx)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-neutral-900 text-white shadow-2xs'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full transition-transform duration-200"
                  style={{ backgroundColor: item.accentColor }}
                />
                <span>{item.name.split(' ')[0]}</span>
              </button>
            )
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50/80 px-2.5 py-1 text-[11px] font-medium text-indigo-700">
          <Sparkles className="h-3 w-3" />
          Interactive Live Sandbox
        </span>
      </div>

      {/* Outer Browser Window Frame */}
      <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-2xl shadow-neutral-900/8 transition-shadow duration-300">
        {/* Browser Top Bar */}
        <div className="flex h-10 items-center justify-between border-b border-neutral-200 bg-neutral-50/95 px-3 sm:px-4">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-300/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/90" />
          </div>

          <div className="flex flex-1 max-w-[200px] sm:max-w-xs items-center justify-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-mono text-neutral-600 min-w-0 mx-2 shadow-2xs">
            <Lock className="h-3 w-3 text-emerald-600 shrink-0" />
            <span className="truncate">
              {getPublicDisplayHost()}/{business.slug}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline text-[10px] font-medium text-neutral-400">Live</span>
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
          </div>
        </div>

        {/* Browser Viewport Content */}
        <div className="relative bg-gradient-to-b from-neutral-50/80 to-neutral-100/50 p-3.5 sm:p-6 lg:p-7">
          <div
            key={business.id}
            className="animate-panel-enter mx-auto max-w-md rounded-2xl border border-neutral-200/90 bg-white p-4 sm:p-6 shadow-sm"
          >
            {/* Business Logo & Header */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${business.accentBg} text-white shadow-sm ring-4 ring-neutral-100 transition-all duration-300`}
              >
                <span className="text-base font-bold tracking-tight">{business.initials}</span>
              </div>

              <div className="mt-3 flex items-center gap-1.5">
                <h3 className="text-base font-semibold text-neutral-900">{business.name}</h3>
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  style={{ color: business.accentColor }}
                />
              </div>

              <p className="mt-1 text-xs text-neutral-500 leading-relaxed max-w-xs">
                {business.description}
              </p>
            </div>

            {/* Star Rating Selector */}
            <div className="mt-5 border-t border-neutral-100 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-700">
                  Tap a star to test routing:
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors duration-200 ${
                    isPrivateMode
                      ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                  }`}
                >
                  {isPrivateMode ? '1–3★ Private Shield' : '4–5★ Google Flow'}
                </span>
              </div>

              <div
                className="mt-2.5 flex justify-center gap-1.5"
                onMouseLeave={() => setHoverRating(null)}
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= effectiveRating
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onClick={() => handleStarClick(star)}
                      className="group rounded-lg p-1.5 transition-transform duration-150 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-6 w-6 transition-all duration-150 ${
                          active
                            ? 'fill-amber-400 text-amber-400 drop-shadow-2xs'
                            : 'fill-neutral-100 text-neutral-300'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>

              {/* Conditional Real Flow: 4-5 stars vs 1-3 stars */}
              {!isPrivateMode ? (
                <div key="google-mode" className="animate-panel-enter mt-4">
                  {/* Language + Prompt Switcher Bar */}
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <Globe className="h-3 w-3 text-neutral-400 mr-0.5" />
                      {business.prompts.map((p, idx) => (
                        <button
                          key={p.locale}
                          type="button"
                          onClick={() => handleLocaleChange(idx)}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            idx === localeIndex
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70'
                          }`}
                        >
                          {p.localeLabel}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleShufflePrompt}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                      title="Rotate saved review template"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>New idea</span>
                    </button>
                  </div>

                  {/* Editable Prompt Textarea */}
                  <div>
                    <label htmlFor="mock-feedback" className="sr-only">
                      Suggested review text
                    </label>
                    <textarea
                      id="mock-feedback"
                      rows={3}
                      value={displayedReviewText}
                      onChange={(e) => setCustomText(e.target.value)}
                      className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 text-xs leading-relaxed text-neutral-700 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Continue to Google Button */}
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={handleGoogleFlow}
                      className="group flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:bg-neutral-800 active:scale-[0.99] cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>
                        {copied
                          ? 'Review Copied! Opening Google...'
                          : 'Copy Review & Continue to Google'}
                      </span>
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                      )}
                    </button>
                  </div>

                  {googleSimulated && (
                    <p className="animate-panel-enter mt-2 text-center text-[11px] font-medium text-emerald-700">
                      Text copied to clipboard &amp; Google click recorded in analytics.
                    </p>
                  )}
                </div>
              ) : (
                <div key="private-mode" className="animate-panel-enter mt-4">
                  {privateSubmitted ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
                      <p className="mt-2 text-xs font-semibold text-emerald-950">
                        Sent Privately to {business.name}
                      </p>
                      <p className="mt-1 text-[11px] text-emerald-800/80">
                        Captured inside the owner&apos;s resolution inbox instead of public Google
                        Reviews.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleStarClick(5)}
                        className="mt-3 inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-2xs ring-1 ring-emerald-200 hover:bg-emerald-50 cursor-pointer"
                      >
                        Switch back to 5★ flow
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handlePrivateSubmit} className="space-y-2.5">
                      <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 p-2.5 text-left">
                        <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] leading-snug text-amber-900">
                          We&apos;re sorry it wasn&apos;t 5 stars. Share your feedback privately
                          with management so we can make it right.
                        </p>
                      </div>
                      <textarea
                        rows={2}
                        value={privateNote}
                        onChange={(e) => setPrivateNote(e.target.value)}
                        className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50/70 p-2.5 text-xs text-neutral-700 focus:border-amber-500 focus:bg-white focus:outline-none"
                        placeholder="Tell us what we could improve..."
                      />
                      <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-700 active:scale-[0.99] cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Private Feedback</span>
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Floating Inset: Live Telemetry & Quick Share Card */}
          <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-right-4 sm:w-72 rounded-xl border border-neutral-200/90 bg-white/95 p-3.5 shadow-xl shadow-neutral-900/10 backdrop-blur-sm animate-float-slow">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-semibold text-neutral-700">
                  Live Funnel Telemetry
                </span>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                {business.qrScans} QR scans
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="truncate font-medium text-neutral-900 pr-2">{business.name}</span>
              <span className="flex shrink-0 items-center gap-1 font-semibold text-emerald-600 text-[11px]">
                <TrendingUp className="h-3 w-3" />
                {displayGoogleClicks} Google clicks
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-neutral-50 border border-neutral-100 px-2.5 py-1.5 text-[11px] text-neutral-600">
              <span className="truncate font-medium text-indigo-700">{lastEventLabel}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText?.(`${getPublicDisplayHost()}/${business.slug}`).catch(() => {})
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1800)
                }}
                className="ml-2 flex shrink-0 items-center gap-1 font-semibold text-neutral-700 hover:text-indigo-600 cursor-pointer"
                title="Copy sample link"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
