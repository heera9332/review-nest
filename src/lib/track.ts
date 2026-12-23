/**
 * Client-side utility for non-blocking internal stats and event tracking.
 * Uses navigator.sendBeacon when available so requests never block page unloads or redirects.
 */

export interface TrackEventParams {
  businessId: string
  slug?: string
  event: 'view' | 'google_click' | 'qr_scan' | 'rating' | 'internal_feedback'
  rating?: number
  source?: string
  locale?: string
  reviewId?: string
  reviewText?: string
}

export function trackEvent(params: TrackEventParams): void {
  if (typeof window === 'undefined') return

  try {
    const payload = JSON.stringify(params)
    const url = '/api/track'

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' })
      navigator.sendBeacon(url, blob)
    } else {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {
        // Silently catch tracking errors so customer experience is never impacted
      })
    }
  } catch {
    // Fail silently
  }
}
