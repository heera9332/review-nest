import type { Product, Media } from '@/payload-types'

/**
 * Format an integer base amount (e.g. paise for INR: 49900 = ₹499.00; cents for USD: 2500 = $25.00)
 * to a formatted currency price string. Defaults to INR (₹).
 */
export function formatProductPrice(
  amount?: number | null,
  currency: 'INR' | 'USD' = 'INR',
): string {
  if (amount === undefined || amount === null) {
    return 'Price on request'
  }

  // If price is 0
  if (amount === 0) {
    return 'Free'
  }

  // Stored as base value (e.g. paise in INR: 49900 = ₹499.00; cents in USD: 4999 = $49.99)
  const value = amount / 100

  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value)
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Extract the effective display price from product data, prioritizing INR.
 */
export function getProductDisplayPrice(product?: {
  priceInINR?: number | null
  priceInUSD?: number | null
} | null): {
  amount: number | null
  currency: 'INR' | 'USD'
  formatted: string
} {
  if (!product) {
    return { amount: null, currency: 'INR', formatted: 'Price on request' }
  }

  if (typeof product.priceInINR === 'number' && product.priceInINR !== null) {
    return {
      amount: product.priceInINR,
      currency: 'INR',
      formatted: formatProductPrice(product.priceInINR, 'INR'),
    }
  }

  if (typeof product.priceInUSD === 'number' && product.priceInUSD !== null) {
    return {
      amount: product.priceInUSD,
      currency: 'INR',
      formatted: formatProductPrice(product.priceInUSD, 'INR'),
    }
  }

  return { amount: null, currency: 'INR', formatted: 'Price on request' }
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
