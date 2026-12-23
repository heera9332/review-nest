'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Star,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  MapPin,
  Phone,
  Mail,
  Globe,
  Sparkles,
  Share2,
  MessageSquareHeart,
  Loader2,
  AlertCircle,
  Send,
  RefreshCw,
} from 'lucide-react'
import { getGoogleReviewDestinationUrl, getPublicBusinessUrl } from '@/lib/site-url'
import { trackEvent } from '@/lib/track'
import {
  buildWhatsAppSupportUrl,
  resolveSupportWhatsApp,
  type AllowedWhatsAppOrderNumber,
} from '@/lib/contact-utils'

export interface SupportContactData {
  email?: string | null
  phone?: string | null
  whatsapp?: string | null
  whatsappOrderNumber?: AllowedWhatsAppOrderNumber[] | null
}

export interface PublicBusinessData {
  id: string
  name: string
  slug: string
  isVerified?: boolean | null
  category?: string | null
  description?: string | null
  status?: string | null
  email?: string | null
  phone?: string | null
  website?: string | null
  address?: {
    street?: string | null
    city?: string | null
    state?: string | null
    postalCode?: string | null
    country?: string | null
  } | null
  logoUrl?: string | null
  bannerUrl?: string | null
  googleReviewUrl: string
  settings?: {
    primaryColor?: string | null
    showRatingStars?: boolean | null
    showDescription?: boolean | null
  } | null
  savedReviews?: Array<{
    locale: string
    review: string
    id?: string | null
  }> | null
}

interface PublicReviewViewProps {
  business: PublicBusinessData
  supportContact?: SupportContactData | null
  isEmbed?: boolean
  isPreview?: boolean
  initialPromptIndex?: number
  initialRating?: number
}

export function PublicReviewView({
  business,
  supportContact,
  isEmbed = false,
  isPreview = false,
  initialPromptIndex,
  initialRating,
}: PublicReviewViewProps) {
  const primaryColor = business.settings?.primaryColor || '#1a73e8'
  const showRatingStars = business.settings?.showRatingStars !== false
  const showDescription = business.settings?.showDescription !== false

  const hasExplicitInitialRating =
    typeof initialRating === 'number' && initialRating >= 1 && initialRating <= 5

  const normalizedInitialRating = hasExplicitInitialRating ? Math.round(initialRating) : 0

  const [rating, setRating] = useState(normalizedInitialRating)
  const [hasSelectedRating, setHasSelectedRating] = useState(hasExplicitInitialRating)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [copiedReview, setCopiedReview] = useState(false)
  const [copiedPageLink, setCopiedPageLink] = useState(false)
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null)

  // Internal feedback state (triggered when user selects rating < 4)
  const [feedbackText, setFeedbackText] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false)
  const [feedbackError, setFeedbackError] = useState<string | null>(null)
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false)

  const isInternalFeedbackMode = showRatingStars && hasSelectedRating && rating > 0 && rating < 4

  // Locales for saved review templates
  const allSavedReviews = business.savedReviews || []
  const isOutOfCredits = allSavedReviews.length === 0
  const supportWhatsapp = resolveSupportWhatsApp(supportContact)
  const supportWhatsappUrl = supportWhatsapp
    ? buildWhatsAppSupportUrl({
        whatsapp: supportWhatsapp,
        message: `Hello ReviewNest Support! All review credits for "${business.name}" (${business.slug}) have been used. Please help recharge or add more credits.`,
      })
    : null
  const availableLocales = Array.from(new Set(allSavedReviews.map((r) => r.locale).filter(Boolean)))
  const [selectedLocale, setSelectedLocale] = useState<string>(
    availableLocales.length > 0 ? availableLocales[0] : 'en',
  )

  const filteredPrompts = allSavedReviews.filter((r) =>
    availableLocales.length > 0 ? r.locale === selectedLocale : true,
  )

  const defaultPromptIndex =
    typeof initialPromptIndex === 'number' &&
    initialPromptIndex >= 0 &&
    initialPromptIndex < filteredPrompts.length
      ? initialPromptIndex
      : 0

  // Index of the randomly displayed saved review
  const [currentPromptIndex, setCurrentPromptIndex] = useState<number>(defaultPromptIndex)
  const [reviewText, setReviewText] = useState<string>(
    () => filteredPrompts[defaultPromptIndex]?.review || '',
  )
  const [generationKey, setGenerationKey] = useState(0)
  const [displayedPromptText, setDisplayedPromptText] = useState('')
  const [isStreamingPrompt, setIsStreamingPrompt] = useState(false)
  const [consumedPromptIds, setConsumedPromptIds] = useState<string[]>([])
  const consumedPromptIdsRef = useRef<Set<string>>(new Set())
  const streamIntervalRef = useRef<number | null>(null)

  const stopStreaming = (finalText?: string) => {
    if (streamIntervalRef.current !== null) {
      window.clearInterval(streamIntervalRef.current)
      streamIntervalRef.current = null
    }
    if (finalText !== undefined) {
      setDisplayedPromptText(finalText)
      setReviewText(finalText)
    }
    setIsStreamingPrompt(false)
  }

  const getPromptId = (item: { id?: string | null; review: string }) => item.id || item.review

  const readSeenPromptIds = (sessionKey: string): string[] => {
    if (typeof window === 'undefined') return []
    try {
      const stored = sessionStorage.getItem(sessionKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        return Array.isArray(parsed) ? parsed : []
      }
    } catch {
      // ignore storage access errors
    }
    return []
  }

  const persistSeenPromptIds = (sessionKey: string, ids: string[]) => {
    if (typeof window === 'undefined') return
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(ids))
      // Persist session cookie so server-side rendering on refresh also respects the non-repeating session
      document.cookie = `${sessionKey}=${encodeURIComponent(JSON.stringify(ids))}; path=/; SameSite=Lax`
    } catch {
      // ignore storage access errors
    }
  }

  // Track page view and QR scan in our internal analytics system:
  // Count views once per browser session per business, avoiding counts on every page refresh
  useEffect(() => {
    if (typeof window === 'undefined') return

    const sessionKey = `rn_view_${business.id}`
    const alreadyViewed = sessionStorage.getItem(sessionKey)

    const urlParams = new URLSearchParams(window.location.search)
    const isQr = urlParams.get('source') === 'qr' || urlParams.get('ref') === 'qr'
    const source = isEmbed ? 'embed' : isQr ? 'qr' : 'web'

    if (!alreadyViewed) {
      try {
        sessionStorage.setItem(sessionKey, '1')
      } catch {
        // ignore in private browsing modes with storage restrictions
      }

      const eventType = isQr ? 'qr_scan' : 'view'
      trackEvent({
        businessId: business.id,
        slug: business.slug,
        event: eventType,
        source,
        locale: selectedLocale,
      })
    }
  }, [business.id, business.slug, isEmbed])

  // Pick one saved review at random without repeating within the current browser session
  useEffect(() => {
    if (filteredPrompts.length === 0) {
      setReviewText('')
      return
    }

    if (filteredPrompts.length === 1) {
      setCurrentPromptIndex(0)
      setReviewText(filteredPrompts[0].review)
      return
    }

    const sessionKey = `rn_seen_prompts_${business.id}_${selectedLocale}`
    let seenIdentifiers = readSeenPromptIds(sessionKey)
    const availablePrompts = filteredPrompts
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !consumedPromptIdsRef.current.has(getPromptId(item)))

    if (availablePrompts.length === 0) {
      setReviewText('')
      return
    }

    // Filter prompts that haven't been shown in this session yet
    const unseenPrompts = availablePrompts.filter(
      ({ item }) => !seenIdentifiers.includes(getPromptId(item)),
    )

    let chosenIndex: number

    // If an initial candidate from the server exists for default locale and hasn't been shown yet, prioritize it
    const isDefaultLocale =
      selectedLocale === (availableLocales.length > 0 ? availableLocales[0] : 'en')
    const initialCandidate =
      isDefaultLocale &&
      typeof initialPromptIndex === 'number' &&
      initialPromptIndex >= 0 &&
      initialPromptIndex < filteredPrompts.length
        ? initialPromptIndex
        : null

    if (
      initialCandidate !== null &&
      !consumedPromptIdsRef.current.has(getPromptId(filteredPrompts[initialCandidate])) &&
      !seenIdentifiers.includes(getPromptId(filteredPrompts[initialCandidate]))
    ) {
      chosenIndex = initialCandidate
      seenIdentifiers.push(getPromptId(filteredPrompts[chosenIndex]))
    } else if (unseenPrompts.length > 0) {
      // Pick a random unshown prompt
      const randomCandidate = unseenPrompts[Math.floor(Math.random() * unseenPrompts.length)]
      chosenIndex = randomCandidate.index
      seenIdentifiers.push(getPromptId(randomCandidate.item))
    } else {
      // All available prompts have been shown in this session: reset cycle and pick a random one
      const randomCandidate = availablePrompts[Math.floor(Math.random() * availablePrompts.length)]
      chosenIndex = randomCandidate.index
      seenIdentifiers = [getPromptId(randomCandidate.item)]
    }

    persistSeenPromptIds(sessionKey, seenIdentifiers)

    setCurrentPromptIndex(chosenIndex)
    setReviewText(filteredPrompts[chosenIndex].review)
  }, [business.id, selectedLocale, filteredPrompts.length, initialPromptIndex])

  const currentPrompt = filteredPrompts[currentPromptIndex] || filteredPrompts[0]
  const activePromptReview = currentPrompt?.review || ''
  const hasUnconsumedPrompts = filteredPrompts.some(
    (item) => !consumedPromptIds.includes(getPromptId(item)),
  )

  // Animate review notes text with an LLM-style streaming effect
  useEffect(() => {
    if (streamIntervalRef.current !== null) {
      window.clearInterval(streamIntervalRef.current)
      streamIntervalRef.current = null
    }

    if (!activePromptReview) {
      setDisplayedPromptText('')
      setIsStreamingPrompt(false)
      return
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      setDisplayedPromptText(activePromptReview)
      setIsStreamingPrompt(false)
      return
    }

    setDisplayedPromptText('')
    setIsStreamingPrompt(true)

    let cursor = 0
    // Adaptive chunk size so short reviews type briskly and long reviews finish in ~1.5-2s
    const tickMs = 24
    const targetTicks = Math.min(85, Math.max(20, Math.ceil(activePromptReview.length / 2)))
    const chunkSize = Math.max(1, Math.ceil(activePromptReview.length / targetTicks))

    streamIntervalRef.current = window.setInterval(() => {
      cursor = Math.min(activePromptReview.length, cursor + chunkSize)
      setDisplayedPromptText(activePromptReview.slice(0, cursor))

      if (cursor >= activePromptReview.length) {
        if (streamIntervalRef.current !== null) {
          window.clearInterval(streamIntervalRef.current)
          streamIntervalRef.current = null
        }
        setIsStreamingPrompt(false)
      }
    }, tickMs)

    return () => {
      if (streamIntervalRef.current !== null) {
        window.clearInterval(streamIntervalRef.current)
        streamIntervalRef.current = null
      }
    }
  }, [activePromptReview, generationKey])

  // Shuffle to another saved review and replay the streaming animation
  const handleRegeneratePrompt = () => {
    if (filteredPrompts.length === 0) return

    if (filteredPrompts.length === 1) {
      setReviewText(filteredPrompts[0].review)
      setCopiedReview(false)
      setGenerationKey((prev) => prev + 1)
      return
    }

    const availablePrompts = filteredPrompts
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !consumedPromptIdsRef.current.has(getPromptId(item)))

    if (availablePrompts.length === 0) return

    if (availablePrompts.length === 1) {
      const onlyPrompt = availablePrompts[0]
      setCurrentPromptIndex(onlyPrompt.index)
      setReviewText(onlyPrompt.item.review)
      setCopiedReview(false)
      setGenerationKey((prev) => prev + 1)
      return
    }

    const sessionKey = `rn_seen_prompts_${business.id}_${selectedLocale}`
    let seenIdentifiers = readSeenPromptIds(sessionKey)

    const unseenPrompts = availablePrompts.filter(
      ({ item, index }) =>
        index !== currentPromptIndex && !seenIdentifiers.includes(getPromptId(item)),
    )

    let chosenIndex: number

    if (unseenPrompts.length > 0) {
      const randomCandidate = unseenPrompts[Math.floor(Math.random() * unseenPrompts.length)]
      chosenIndex = randomCandidate.index
      seenIdentifiers.push(getPromptId(randomCandidate.item))
    } else {
      // All remaining prompts have been shown in this session: reset cycle and pick a different random one
      const otherPrompts = availablePrompts.filter(({ index }) => index !== currentPromptIndex)
      const pool = otherPrompts.length > 0 ? otherPrompts : availablePrompts
      const randomCandidate = pool[Math.floor(Math.random() * pool.length)]
      chosenIndex = randomCandidate.index
      seenIdentifiers = [getPromptId(randomCandidate.item)]
    }

    persistSeenPromptIds(sessionKey, seenIdentifiers)
    setCurrentPromptIndex(chosenIndex)
    setReviewText(filteredPrompts[chosenIndex].review)
    setCopiedReview(false)
    setGenerationKey((prev) => prev + 1)
  }

  // Copy review text to clipboard
  const handleCopyReview = async () => {
    const textToCopy = reviewText.trim()
    if (!textToCopy) return
    if (isStreamingPrompt) {
      stopStreaming(reviewText)
    }
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopiedReview(true)
      setTimeout(() => setCopiedReview(false), 2500)
    } catch {
      // ignore clipboard error
    }
  }

  // Copy page URL to share
  const handleSharePage = async () => {
    const url = getPublicBusinessUrl(business.slug)
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Review ${business.name}`,
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        setCopiedPageLink(true)
        setTimeout(() => setCopiedPageLink(false), 2000)
      }
    } catch {
      // ignore
    }
  }

  // Select/apply prompt text
  const handleSelectPrompt = (prompt: string) => {
    setReviewText(prompt)
  }

  const handleRatingSelect = (selectedStar: number) => {
    setRating(selectedStar)
    setHasSelectedRating(true)
    setFeedbackError(null)
    if (selectedStar >= 4) {
      setFeedbackSubmitted(false)
    }
    trackEvent({
      businessId: business.id,
      slug: business.slug,
      event: 'rating',
      rating: selectedStar,
      source: isEmbed ? 'embed' : 'web',
      locale: selectedLocale,
    })
  }

  // Handle Internal Feedback Submission (when stars < 4)
  const handleSubmitInternalFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedbackError(null)

    if (!feedbackText.trim()) {
      setFeedbackError('Please share your feedback so we can improve.')
      return
    }

    setFeedbackSubmitting(true)
    try {
      let source: 'web' | 'embed' | 'qr' = isEmbed ? 'embed' : 'web'
      if (!isEmbed && typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search)
        if (urlParams.get('source') === 'qr' || urlParams.get('ref') === 'qr') {
          source = 'qr'
        }
      }

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          slug: business.slug,
          rating,
          feedback: feedbackText.trim(),
          customerName: customerName.trim() || undefined,
          customerEmail: customerEmail.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          source,
          locale: selectedLocale,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to submit feedback. Please try again.')
      }

      setFeedbackSubmitted(true)
    } catch (err: unknown) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Something went wrong while saving your feedback.',
      )
    } finally {
      setFeedbackSubmitting(false)
    }
  }

  // Handle CTA Click: Copy review to clipboard and open Google Review link
  const handleOpenGoogle = async () => {
    if (isOutOfCredits) return
    const textToCopy = reviewText.trim()
    if (isStreamingPrompt) {
      stopStreaming(reviewText)
    }

    const promptToConsume =
      currentPrompt && !consumedPromptIdsRef.current.has(getPromptId(currentPrompt))
        ? currentPrompt
        : null

    if (promptToConsume) {
      const consumedKey = getPromptId(promptToConsume)
      consumedPromptIdsRef.current.add(consumedKey)
      setConsumedPromptIds((prev) => (prev.includes(consumedKey) ? prev : [...prev, consumedKey]))
    }

    // Track redirect to Google and delete the generated saved review from database
    trackEvent({
      businessId: business.id,
      slug: business.slug,
      event: 'google_click',
      rating: rating > 0 ? rating : undefined,
      source: isEmbed ? 'embed' : 'web',
      locale: promptToConsume?.locale || selectedLocale,
      ...(promptToConsume
        ? {
            reviewId: promptToConsume.id || undefined,
            reviewText: promptToConsume.review,
          }
        : {}),
    })
    if (textToCopy) {
      try {
        await navigator.clipboard.writeText(textToCopy)
        setRedirectNotice(
          'Review text copied to clipboard! Simply paste (Ctrl+V / Cmd+V) when Google Reviews opens.',
        )
      } catch {
        setRedirectNotice('Opening Google Reviews...')
      }
    } else {
      setRedirectNotice('Opening Google Reviews...')
    }

    // Resolves Google Review destination (appends query params where supported)
    const finalDestination = getGoogleReviewDestinationUrl(
      business.googleReviewUrl,
      textToCopy || undefined,
    )

    // Open Google Review destination in a new window/tab
    if (typeof window !== 'undefined') {
      window.open(finalDestination, '_blank', 'noopener,noreferrer')
    }

    setTimeout(() => {
      setRedirectNotice(null)
    }, 6000)
  }

  // Sentiment feedback label based on star rating
  const getRatingLabel = (stars: number) => {
    switch (stars) {
      case 5:
        return 'Outstanding! Loved every moment ⭐'
      case 4:
        return 'Great experience! ⭐'
      case 3:
        return 'Good service'
      case 2:
        return 'Could be improved'
      case 1:
        return 'Disappointing experience'
      default:
        return ''
    }
  }

  // Address line construction
  const formattedAddress = [
    business.address?.street,
    business.address?.city,
    business.address?.state,
    business.address?.postalCode,
    business.address?.country,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div
      className={`w-full ${
        isEmbed
          ? 'p-0 max-w-full'
          : 'min-h-screen bg-gradient-to-b from-neutral-50 via-white to-neutral-50/50 py-4 sm:py-12 px-3 sm:px-4'
      }`}
    >
      {/* Pending verification preview banner */}
      {isPreview && (
        <div className="mx-auto mb-6 max-w-xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="shrink-0 rounded-md bg-amber-200 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-900">
              Preview Mode
            </span>
            <p className="text-xs sm:text-sm leading-relaxed">
              This business is currently <strong>pending admin verification</strong>. Only you and
              administrators can preview this page. Once verified by an admin, it will be
              publicly visible.
            </p>
          </div>
        </div>
      )}
      <div className="mx-auto w-full max-w-lg">
        {/* Main Card Container */}
        <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-xl shadow-neutral-900/5 transition">
          {/* 1. Header Banner */}
          <div className="relative h-28 sm:h-36 w-full overflow-hidden bg-neutral-900">
            {business.bannerUrl ? (
              <img
                src={business.bannerUrl}
                alt={`${business.name} banner`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor} 0%, #1e1b4b 100%)`,
                }}
              />
            )}

            {/* Top action pills: Share */}
            {!isEmbed && (
              <div className="absolute right-3 top-3 z-10">
                <button
                  type="button"
                  onClick={handleSharePage}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md transition hover:bg-black/60 focus:outline-none cursor-pointer"
                  title="Share review link"
                >
                  {copiedPageLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* 2. Business Profile Header */}
          <div className="relative px-4 sm:px-6 pb-5 sm:pb-6 pt-0 text-center">
            {/* Business Logo Avatar */}
            <div className="relative -mt-12 mb-3 inline-block">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={`${business.name} logo`}
                  className="h-22 w-22 rounded-2xl border-4 border-white object-cover shadow-md bg-white"
                />
              ) : (
                <div
                  className="flex h-22 w-22 items-center justify-center rounded-2xl border-4 border-white text-2xl font-bold text-white shadow-md"
                  style={{ backgroundColor: primaryColor }}
                >
                  {business.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            {/* Business Name & Verification */}
            <div className="flex items-center justify-center gap-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
                {business.name}
              </h1>
              {business.isVerified && (
                <span title="Verified Business" className="inline-flex items-center">
                  <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: primaryColor }} />
                </span>
              )}
            </div>

            {/* Category badge */}
            {business.category && (
              <div className="mt-1.5 flex justify-center">
                <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600">
                  {business.category}
                </span>
              </div>
            )}

            {/* Description */}
            {showDescription && business.description && (
              <p className="mx-auto mt-2.5 max-w-md text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {business.description}
              </p>
            )}

            {/* Location pill */}
            {formattedAddress && (
              <div className="mt-3 flex items-center justify-center gap-1 text-xs text-neutral-500">
                <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                <span className="truncate max-w-xs">{formattedAddress}</span>
              </div>
            )}

            {/* 3. Interactive Review Form */}
            <div className="mt-6 rounded-xl border border-neutral-100 bg-neutral-50/60 p-3.5 sm:p-5 text-left">
              {/* Star Rating Section */}
              {showRatingStars && (
                <div className="text-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    How was your experience?
                  </p>
                  <div className="mt-2.5 flex items-center justify-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const activeRating = hoverRating !== null ? hoverRating : rating
                      const isFilled = star <= activeRating
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleRatingSelect(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(null)}
                          className="p-1 transition-transform hover:scale-110 focus:outline-none cursor-pointer"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`h-7 w-7 transition-colors ${
                              isFilled
                                ? 'fill-amber-400 text-amber-400 drop-shadow-2xs'
                                : 'fill-neutral-200 text-neutral-300'
                            }`}
                          />
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-1 text-xs font-medium text-amber-600">
                    {getRatingLabel(hoverRating !== null ? hoverRating : rating)}
                  </p>
                </div>
              )}

              {/* Internal Feedback System (shown when rating < 4 stars) */}
              {isInternalFeedbackMode ? (
                <div className="mt-5 border-t border-neutral-200/60 pt-4">
                  {feedbackSubmitted ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 text-center space-y-2.5">
                      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-emerald-950">
                        Thank you for your feedback!
                      </h3>
                      <p className="text-xs text-emerald-800 leading-relaxed max-w-sm mx-auto">
                        Your {rating}-star feedback has been saved and sent directly to{' '}
                        <strong>{business.name}</strong>&apos;s team so we can address it promptly.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFeedbackSubmitted(false)
                          setFeedbackText('')
                          setCustomerName('')
                          setCustomerEmail('')
                          setCustomerPhone('')
                          setFeedbackError(null)
                        }}
                        className="mt-1 inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50 transition cursor-pointer"
                      >
                        Submit another response
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitInternalFeedback} className="space-y-3.5">
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950">
                        <MessageSquareHeart className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                        <div>
                          <p className="font-semibold">
                            We&apos;d love to make this right
                          </p>
                          <p className="mt-0.5 text-[11px] text-amber-800 leading-relaxed">
                            Share your feedback privately with {business.name}. Your message goes
                            directly to our management team.
                          </p>
                        </div>
                      </div>

                      {feedbackError && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>{feedbackError}</span>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="internal-feedback"
                          className="block text-xs font-medium text-neutral-700 mb-1.5"
                        >
                          Tell us what went wrong or how we can improve *
                        </label>
                        <textarea
                          id="internal-feedback"
                          rows={4}
                          required
                          value={feedbackText}
                          onChange={(e) => setFeedbackText(e.target.value)}
                          placeholder="Please describe your experience so we can follow up and resolve it..."
                          className="w-full resize-none rounded-xl border border-neutral-200 bg-white p-3 text-xs sm:text-sm text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="customer-name"
                            className="block text-[11px] font-medium text-neutral-600 mb-1"
                          >
                            Your Name (Optional)
                          </label>
                          <input
                            id="customer-name"
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="John Doe"
                            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="customer-email"
                            className="block text-[11px] font-medium text-neutral-600 mb-1"
                          >
                            Email (Optional)
                          </label>
                          <input
                            id="customer-email"
                            type="email"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="customer-phone"
                          className="block text-[11px] font-medium text-neutral-600 mb-1"
                        >
                          Phone Number (Optional)
                        </label>
                        <input
                          id="customer-phone"
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={feedbackSubmitting}
                        className="group relative flex w-full items-center justify-center gap-2 rounded-xl py-3 px-4 text-xs sm:text-sm font-semibold text-white shadow-md transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {feedbackSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Submitting Feedback...</span>
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            <span>Submit Private Feedback</span>
                          </>
                        )}
                      </button>

                      <p className="text-center text-[11px] text-neutral-400">
                        Submitted directly to {business.name} — never posted publicly.
                      </p>
                    </form>
                  )}
                </div>
              ) : isOutOfCredits ? (
                <div className="mt-5 border-t border-neutral-200/60 pt-4">
                  <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-5 text-center space-y-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <AlertCircle className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-amber-950">
                        Review credits exhausted
                      </h3>
                      <p className="text-xs text-amber-900/90 leading-relaxed max-w-sm mx-auto">
                        All review credits for <strong>{business.name}</strong> have been used, so
                        Google Reviews are currently unavailable. Please contact{' '}
                        <strong>ReviewNest</strong> to recharge or add more credits.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2 pt-1">
                      {supportWhatsappUrl && (
                        <a
                          href={supportWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                        >
                          <MessageSquareHeart className="h-3.5 w-3.5" />
                          <span>Recharge via WhatsApp</span>
                          <ExternalLink className="h-3 w-3 opacity-80" />
                        </a>
                      )}
                      {supportContact?.email && (
                        <a
                          href={`mailto:${supportContact.email}?subject=${encodeURIComponent(
                            `Recharge Review Credits — ${business.name}`,
                          )}`}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-950 transition hover:bg-amber-100/70"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Email Support</span>
                        </a>
                      )}
                      {supportContact?.phone && (
                        <a
                          href={`tel:${supportContact.phone}`}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-950 transition hover:bg-amber-100/70"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>Call Support</span>
                        </a>
                      )}
                      <Link
                        href="/contact"
                        target={isEmbed ? '_blank' : undefined}
                        rel={isEmbed ? 'noopener noreferrer' : undefined}
                        className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-950 transition hover:bg-amber-100/70"
                      >
                        <span>Contact Company</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Editable Review Textarea */}
                  <div className="mt-5 border-t border-neutral-200/60 pt-4">
                    {availableLocales.length > 1 && (
                      <div className="mb-3 flex justify-end">
                        <div className="inline-flex rounded-lg border bg-white p-0.5 text-[11px]">
                          {availableLocales.map((loc) => (
                            <button
                              key={loc}
                              type="button"
                              onClick={() => setSelectedLocale(loc)}
                              className={`rounded-md px-2 py-0.5 uppercase font-medium transition cursor-pointer ${
                                selectedLocale === loc
                                  ? 'bg-neutral-900 text-white'
                                  : 'text-neutral-500 hover:text-neutral-900'
                              }`}
                            >
                              {loc}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="customer-review"
                        className="inline-flex items-center text-xs font-medium text-neutral-700"
                      >
                        Your Review Notes (Optional):
                        {isStreamingPrompt && (
                          <span
                            aria-hidden="true"
                            className="ml-1.5 inline-block h-3 w-[2px] rounded-full bg-indigo-500 animate-pulse"
                          />
                        )}
                      </label>
                      <div className="flex items-center gap-2">
                        {hasUnconsumedPrompts && (
                          <button
                            type="button"
                            onClick={handleRegeneratePrompt}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-[0.98] cursor-pointer"
                            aria-label="Regenerate review"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${isStreamingPrompt ? 'animate-spin text-indigo-600' : ''}`}
                            />
                            <span>Regenerate Review</span>
                          </button>
                        )}
                        {reviewText && (
                          <button
                            type="button"
                            onClick={handleCopyReview}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                          >
                            {copiedReview ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span className="text-emerald-600">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy Text</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      id="customer-review"
                      rows={3}
                      value={isStreamingPrompt ? displayedPromptText : reviewText}
                      onChange={(e) => {
                        if (isStreamingPrompt) {
                          stopStreaming()
                        }
                        setReviewText(e.target.value)
                      }}
                      placeholder="Tap the suggestion above or write your experience here. We'll copy it for you when you proceed to Google!"
                      className={`w-full resize-none rounded-xl border bg-white p-3 text-xs sm:text-sm text-neutral-800 placeholder-neutral-400 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                        isStreamingPrompt
                          ? 'border-indigo-300 ring-1 ring-indigo-300/40'
                          : 'border-neutral-200'
                      }`}
                    />
                  </div>

                  {/* Toast / Notice banner when Google Review button is clicked */}
                  {redirectNotice && (
                    <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 animate-in fade-in">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                        <div className="flex-1 space-y-1">
                          <p className="font-semibold">{redirectNotice}</p>
                          <p className="text-[11px] text-emerald-700">
                            Didn&apos;t open automatically?{' '}
                            <a
                              href={getGoogleReviewDestinationUrl(
                                business.googleReviewUrl,
                                reviewText.trim(),
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium underline hover:text-emerald-900"
                            >
                              Click here to open Google Reviews &rarr;
                            </a>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Primary CTA: Continue to Google Reviews */}
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={handleOpenGoogle}
                      className="group relative flex w-full items-center justify-center gap-2.5 rounded-xl py-3 px-4 text-xs sm:text-sm font-semibold text-white shadow-md transition hover:opacity-95 active:scale-[0.99] cursor-pointer"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {/* Official Google G Logo */}
                      <svg className="h-4 w-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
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
                      <span>Review Us on Google</span>
                      <ExternalLink className="h-4 w-4 opacity-80 group-hover:opacity-100 transition" />
                    </button>

                    <p className="mt-2 text-center text-[11px] text-neutral-400">
                      Directly opens Google Business Review in a new tab.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* 4. Business Contact Info Strip */}
            {(business.phone || business.email || business.website) && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-neutral-100 text-xs text-neutral-600">
                {business.phone && (
                  <a
                    href={`tel:${business.phone}`}
                    className="inline-flex items-center gap-1 hover:text-neutral-900 transition"
                  >
                    <Phone className="h-3.5 w-3.5 text-neutral-400" />
                    <span>{business.phone}</span>
                  </a>
                )}

                {business.email && (
                  <a
                    href={`mailto:${business.email}`}
                    className="inline-flex items-center gap-1 hover:text-neutral-900 transition"
                  >
                    <Mail className="h-3.5 w-3.5 text-neutral-400" />
                    <span>{business.email}</span>
                  </a>
                )}

                {business.website && (
                  <a
                    href={
                      business.website.startsWith('http')
                        ? business.website
                        : `https://${business.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-neutral-900 transition"
                  >
                    <Globe className="h-3.5 w-3.5 text-neutral-400" />
                    <span>Website</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 5. Footer Branding */}
        {!isEmbed && (
          <footer className="mt-6 text-center text-xs text-neutral-400">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition hover:text-neutral-600"
            >
              <span>Powered by</span>
              <span className="font-semibold text-neutral-700">ReviewNest</span>
            </Link>
          </footer>
        )}
      </div>
    </div>
  )
}
