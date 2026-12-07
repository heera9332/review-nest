const DEFAULT_DEV_URL = 'http://localhost:3000'
const PRODUCTION_URL = 'https://reviewnest.com'
const EXTRA_ALLOWED_ORIGINS = [PRODUCTION_URL, 'https://reviewnest.vipdigitalhub.com'] as const

/**
 * Resolves the canonical server URL for Payload's serverURL setting.
 */
export function getServerURL(): string {
  return (
    process.env.NEXT_PUBLIC_SERVER_URL ||
    (process.env.NODE_ENV === 'production' ? PRODUCTION_URL : DEFAULT_DEV_URL)
  )
}

/**
 * Builds the list of allowed origins shared by Payload CORS and CSRF checks.
 */
export function getAllowedOrigins(): string[] {
  return [
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SERVER_URL || DEFAULT_DEV_URL,
    ...EXTRA_ALLOWED_ORIGINS,
  ].filter((origin): origin is string => Boolean(origin))
}

/**
 * Resolves the base site URL without trailing slashes for SEO metadata URLs.
 */
export function getSeoSiteURL(): string {
  return (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    DEFAULT_DEV_URL
  ).replace(/\/+$/, '')
}
