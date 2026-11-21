import type { Product, Media } from '@/payload-types'

/**
 * Format an integer cents amount (or numeric price) to a formatted USD price string.
 * In Payload ecommerce plugin, prices are stored in base currency units (cents for USD: 2500 = $25.00).
 */
export function formatProductPrice(priceInUSD?: number | null): string {
  if (priceInUSD === undefined || priceInUSD === null) {
    return 'Price on request'
  }

  // If price is 0
  if (priceInUSD === 0) {
    return 'Free'
  }

  // Stored as base value (e.g. cents in USD: 4999 = $49.99)
  const dollars = priceInUSD / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(dollars)
}

/**
 * Extract image URL from a featured image or media relationship.
 */
export function getProductImageUrl(
  image?: (string | null) | Media,
): string | undefined {
  if (!image) return undefined
  if (typeof image === 'object' && 'url' in image && image.url) {
    return image.url
  }
  return undefined
}

/**
 * Get public URL for a product document.
 */
export function getProductUrl(product: { slug?: string | null; id: string }): string {
  if (product.slug) {
    return `/shop/${product.slug}`
  }
  return `/shop/${product.id}`
}
