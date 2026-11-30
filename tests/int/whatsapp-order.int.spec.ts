import { describe, it, expect } from 'vitest'
import {
  formatWhatsAppUrl,
  buildProductWhatsAppOrderUrl,
  buildWhatsAppSupportUrl,
  resolveSupportWhatsApp,
  resolveValidSharedByNumber,
} from '@/lib/contact-utils'
import {
  formatWhatsAppUrl as reExportedFormat,
  buildWhatsAppSupportUrl as reExportedSupportUrl,
  resolveSupportWhatsApp as reExportedResolveSupport,
  resolveValidSharedByNumber as reExportedResolve,
} from '@/lib/contact'
import { formatProductPrice, getProductDisplayPrice } from '@/lib/ecommerce'

describe('WhatsApp Order Inquiry & Pricing Builder', () => {
  describe('formatWhatsAppUrl', () => {
    it('formats plain phone numbers with international prefix', () => {
      expect(formatWhatsAppUrl('+1 (555) 234-5678')).toBe('https://wa.me/15552345678')
      expect(formatWhatsAppUrl('+91 98765 43210')).toBe('https://wa.me/919876543210')
    })

    it('formats 10-digit Indian numbers with country code 91 for wa.me', () => {
      expect(formatWhatsAppUrl('8085589371')).toBe('https://wa.me/918085589371')
      expect(formatWhatsAppUrl('+91 8085589371')).toBe('https://wa.me/918085589371')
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

  describe('resolveValidSharedByNumber (Whitelist & Anti-XSS Security)', () => {
    const allowedTeamList = [
      { number: '8085589371', id: 'num-1' },
      { number: '+91 98765 43210', id: 'num-2' },
    ]
    const defaultSupportNumber = '+15552345678'

    it('accepts exact matching number from the configured whatsappOrderNumber whitelist', () => {
      const resolved = resolveValidSharedByNumber({
        candidate: '8085589371',
        allowedList: allowedTeamList,
        defaultFallback: defaultSupportNumber,
      })
      expect(resolved).toBe('8085589371')
    })

    it('matches local 10-digit candidate against 12-digit international format', () => {
      const resolved = resolveValidSharedByNumber({
        candidate: '9876543210',
        allowedList: allowedTeamList,
        defaultFallback: defaultSupportNumber,
      })
      expect(resolved).toBe('+91 98765 43210')
    })

    it('rejects unknown numbers not in the whitelist and falls back to default support', () => {
      const resolved = resolveValidSharedByNumber({
        candidate: '9999988888',
        allowedList: allowedTeamList,
        defaultFallback: defaultSupportNumber,
      })
      expect(resolved).toBe(defaultSupportNumber)
    })

    it('neutralizes Cross-Site Scripting (XSS) and injection attempts', () => {
      // Script tags
      expect(
        resolveValidSharedByNumber({
          candidate: '<script>alert(1)</script>',
          allowedList: allowedTeamList,
          defaultFallback: defaultSupportNumber,
        })
      ).toBe(defaultSupportNumber)

      // Javascript URI
      expect(
        resolveValidSharedByNumber({
          candidate: 'javascript:alert(document.cookie)',
          allowedList: allowedTeamList,
          defaultFallback: defaultSupportNumber,
        })
      ).toBe(defaultSupportNumber)

      // Attribute injection
      expect(
        resolveValidSharedByNumber({
          candidate: '8085589371"><img src=x onerror=alert(1)>',
          allowedList: allowedTeamList,
          defaultFallback: defaultSupportNumber,
        })
      ).toBe(defaultSupportNumber)

      // SQL / shell delimiters
      expect(
        resolveValidSharedByNumber({
          candidate: '8085589371; DROP TABLE users',
          allowedList: allowedTeamList,
          defaultFallback: defaultSupportNumber,
        })
      ).toBe(defaultSupportNumber)
    })

    it('returns default fallback when candidate is null or undefined', () => {
      expect(
        resolveValidSharedByNumber({
          candidate: null,
          allowedList: allowedTeamList,
          defaultFallback: defaultSupportNumber,
        })
      ).toBe(defaultSupportNumber)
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
        whatsapp: '8085589371',
        productTitle: 'Standy 2',
        priceFormatted: '₹999.00',
        sku: 'STANDY-002',
        quantity: 1,
        productUrl: 'https://reviewnest.vipdigitalhub.com/shop/standy-2?shared-by=8085589371',
        note: 'Business: Apex Dental Clinic, Place link: https://g.page/r/sample',
      })

      expect(url).toContain('https://wa.me/918085589371?text=')
      const textParam = new URL(url).searchParams.get('text')
      expect(textParam).toBeTruthy()
      expect(textParam).toContain('*🛍️ New Order Inquiry — ReviewNest Store*')
      expect(textParam).toContain('*Product:* Standy 2')
      expect(textParam).toContain('*SKU:* STANDY-002')
      expect(textParam).toContain('*Quantity:* 1')
      expect(textParam).toContain('*Price:* ₹999.00')
      expect(textParam).toContain('*Page:* https://reviewnest.vipdigitalhub.com/shop/standy-2?shared-by=8085589371')
      expect(textParam).toContain('*Customer Note / Details:* Business: Apex Dental Clinic')
      expect(textParam).toContain('Hello ReviewNest! I would like to place an order')
    })

    it('falls back gracefully when optional parameters are omitted', () => {
      const url = buildProductWhatsAppOrderUrl({
        productTitle: 'Standy 2',
        priceFormatted: '₹999.00',
      })

      expect(url).toContain('https://wa.me/')
      const textParam = new URL(url).searchParams.get('text')
      expect(textParam).toContain('*Product:* Standy 2')
      expect(textParam).toContain('*Quantity:* 1')
      expect(textParam).toContain('*Price:* ₹999.00')
      expect(textParam).not.toContain('*SKU:*')
      expect(textParam).not.toContain('*Customer Note / Details:*')
    })
  })

  describe('resolveSupportWhatsApp & buildWhatsAppSupportUrl', () => {
    it('re-exports support helpers from @/lib/contact', () => {
      expect(reExportedFormat).toBe(formatWhatsAppUrl)
      expect(reExportedResolve).toBe(resolveValidSharedByNumber)
      expect(reExportedSupportUrl).toBe(buildWhatsAppSupportUrl)
      expect(reExportedResolveSupport).toBe(resolveSupportWhatsApp)
    })

    it('resolves support WhatsApp prioritizing whatsapp, then whatsappOrderNumber, then phone', () => {
      expect(
        resolveSupportWhatsApp({
          whatsapp: '+91 98765 43210',
          whatsappOrderNumber: [{ number: '8085589371' }],
          phone: '+1 555 234 5678',
        })
      ).toBe('+91 98765 43210')

      expect(
        resolveSupportWhatsApp({
          whatsapp: '',
          whatsappOrderNumber: [{ number: '8085589371' }],
          phone: '+1 555 234 5678',
        })
      ).toBe('8085589371')

      expect(
        resolveSupportWhatsApp({
          whatsapp: null,
          whatsappOrderNumber: [],
          phone: '+1 555 234 5678',
        })
      ).toBe('+1 555 234 5678')

      expect(resolveSupportWhatsApp(null)).toBeNull()
    })

    it('builds a WhatsApp support URL with pre-filled support greeting', () => {
      const url = buildWhatsAppSupportUrl({ whatsapp: '8085589371' })
      expect(url).toContain('https://wa.me/918085589371?text=')
      const textParam = new URL(url).searchParams.get('text')
      expect(textParam).toBe('Hello ReviewNest Support! I have a question and need assistance.')
    })

    it('falls back gracefully when no whatsapp is configured', () => {
      const url = buildWhatsAppSupportUrl({ message: 'Need help' })
      expect(url).toContain('https://wa.me/')
      expect(new URL(url).searchParams.get('text')).toBe('Need help')
    })
  })
})
