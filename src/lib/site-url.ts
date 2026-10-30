/**
 * Utility functions for generating dynamic, environment-aware site URLs.
 * In development: defaults to localhost:3000 (or current window.location.origin)
 * In production: defaults to https://reviewnest.com (or NEXT_PUBLIC_SITE_URL / NEXT_PUBLIC_SERVER_URL)
 */

export function getSiteUrl(): string {
  // 1. Explicit environment variable override
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '')
  }
  if (process.env.NEXT_PUBLIC_SERVER_URL) {
    return process.env.NEXT_PUBLIC_SERVER_URL.replace(/\/+$/, '')
  }

  // 2. Client-side browser execution in production or custom domain
  if (typeof window !== 'undefined' && window.location) {
    const { hostname, origin } = window.location
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return origin
    }
  }

  // 3. Environment check
  if (process.env.NODE_ENV === 'production') {
    return 'https://reviewnest.com'
  }

  // 4. Client-side browser execution on localhost in development
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }

  // Default dev server fallback
  return 'http://localhost:3000'
}

/**
 * Returns user-facing hostname string for display (e.g. "localhost:3000" or "reviewnest.com")
 */
export function getPublicDisplayHost(): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_SERVER_URL
  if (siteUrl) {
    try {
      return new URL(siteUrl).host
    } catch {
      // ignore
    }
  }

  if (process.env.NODE_ENV === 'production') {
    return 'reviewnest.com'
  }

  if (typeof window !== 'undefined' && window.location?.host) {
    return window.location.host
  }

  return 'localhost:3000'
}

/**
 * Get full public URL for a business page:
 * e.g. "http://localhost:3000/my-business" in dev
 * or "https://reviewnest.com/my-business" in production
 */
export function getPublicBusinessUrl(slug: string): string {
  const base = getSiteUrl()
  const cleanSlug = (slug || '').replace(/^\/+/, '')
  return `${base}/${cleanSlug}`
}

/**
 * Get full embed iframe URL for a business page:
 * e.g. "http://localhost:3000/embed/my-business" in dev
 * or "https://reviewnest.com/embed/my-business" in production
 */
export function getPublicEmbedUrl(slug: string): string {
  const base = getSiteUrl()
  const cleanSlug = (slug || '').replace(/^\/+/, '')
  return `${base}/embed/${cleanSlug}`
}

/**
 * Resolves a Google Review URL or Google Place ID to a valid writereview link.
 */
export function getGoogleReviewDestinationUrl(urlOrPlaceId?: string): string {
  if (!urlOrPlaceId) return '#'

  const trimmed = urlOrPlaceId.trim()
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  // Assume it is a Google Place ID (e.g. ChIJ...)
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(trimmed)}`
}
