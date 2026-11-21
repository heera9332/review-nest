import { describe, it, expect } from 'vitest'
import { formatWhatsAppUrl, buildProductWhatsAppOrderUrl } from '@/lib/contact-utils'
import { formatWhatsAppUrl as reExportedFormat } from '@/lib/contact'
import { formatProductPrice, getProductDisplayPrice } from '@/lib/ecommerce'

describe('WhatsApp Order Inquiry & Pricing Builder', () => {
  describe('formatWhatsAppUrl', () => {
    it('formats plain phone numbers with international prefix', () => {
      expect(formatWhatsAppUrl('+1 (555) 234-5678')).toBe('https://wa.me/15552345678')
      expect(formatWhatsAppUrl('+91 98765 43210')).toBe('https://wa.me/919876543210')
      expect(formatWhatsAppUrl('9876543210')).toBe('https://wa.me/9876543210')
    })

    it('handles direct wa.me URLs with or without trailing slash', () => {
      expect(formatWhatsAppUrl('https://wa.me/919876543210')).toBe('https://wa.me/919876543210')
      expect(formatWhatsAppUrl('https://wa.me/919876543210/')).toBe('https://wa.me/919876543210')
      expect(formatWhatsAppUrl('wa.me/919876543210')).toBe('https://wa.me/919876543210')
    })

    it('returns null for null, empty or invalid strings', () => {
      expect(formatWhatsAppUrl(null)).toBeNull()
      expect(formatWhatsAppUrl(undefined)).toBeNull()
      expect(formatWhatsAppUrl('   ')).toBeNull()
      expect(formatWhatsAppUrl('invalid')).toBeNull()
    })
  })

  describe('INR & Multi-Currency Pricing Formatter', () => {
    it('correctly formats INR (₹) prices with base units (paise)', () => {
      expect(formatProductPrice(49900, 'INR')).toBe('₹499.00')
      expect(formatProductPrice(500, 'INR')).toBe('₹5.00')
      expect(formatProductPrice(199900, 'INR')).toBe('₹1,999.00')
      expect(formatProductPrice(0, 'INR')).toBe('Free')
      expect(formatProductPrice(null, 'INR')).toBe('Price on request')
    })

    it('resolves product display price prioritizing INR', () => {
      const inrProduct = getProductDisplayPrice({
        priceInINR: 49900,
        priceInUSD: 2500,
      })
      expect(inrProduct.currency).toBe('INR')
      expect(inrProduct.amount).toBe(49900)
      expect(inrProduct.formatted).toBe('₹499.00')

      const legacyProduct = getProductDisplayPrice({
        priceInUSD: 500,
      })
      expect(legacyProduct.currency).toBe('INR')
      expect(legacyProduct.formatted).toBe('₹5.00')
    })
  })

  describe('buildProductWhatsAppOrderUrl', () => {
    it('builds an order URL for Standy 2 with INR pricing and attributes', () => {
      const url = buildProductWhatsAppOrderUrl({
        whatsapp: '+91 98765 43210',
        productTitle: 'Standy 2',
        priceFormatted: '₹499.00',
        sku: 'STANDY-002',
        quantity: 2,
        productUrl: 'https://reviewnest.vipdigitalhub.com/shop/standy-2',
        note: 'Business: Apex Dental Clinic, Place link: https://g.page/r/sample',
      })

      expect(url).toContain('https://wa.me/919876543210?text=')
      const textParam = new URL(url).searchParams.get('text')
      expect(textParam).toBeTruthy()
      expect(textParam).toContain('*🛍️ New Order Inquiry — ReviewNest Store*')
      expect(textParam).toContain('*Product:* Standy 2')
      expect(textParam).toContain('*SKU:* STANDY-002')
      expect(textParam).toContain('*Quantity:* 2')
      expect(textParam).toContain('*Price:* ₹499.00')
      expect(textParam).toContain('*Page:* https://reviewnest.vipdigitalhub.com/shop/standy-2')
      expect(textParam).toContain('*Customer Note / Details:* Business: Apex Dental Clinic')
      expect(textParam).toContain('Hello ReviewNest! I would like to place an order')
    })

    it('falls back gracefully when optional parameters are omitted', () => {
      const url = buildProductWhatsAppOrderUrl({
        productTitle: 'Standy 2',
        priceFormatted: '₹499.00',
      })

      expect(url).toContain('https://wa.me/')
      const textParam = new URL(url).searchParams.get('text')
      expect(textParam).toContain('*Product:* Standy 2')
      expect(textParam).toContain('*Quantity:* 1')
      expect(textParam).toContain('*Price:* ₹499.00')
      expect(textParam).not.toContain('*SKU:*')
      expect(textParam).not.toContain('*Customer Note / Details:*')
    })
  })
})
