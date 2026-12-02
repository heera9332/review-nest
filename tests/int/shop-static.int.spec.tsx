import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { generateStaticParams } from '@/app/(frontend)/shop/[slug]/page'
import { getProductBySlugOrId, getPublishedProducts, getPublishedProductSlugs } from '@/lib/shop'
import {
  ShopReferralProvider,
  ReferralLink,
  ReferralProductOrderActions,
  ReferralFloatingWhatsAppSupport,
  appendSharedByParam,
} from '@/components/shop/ShopReferral'

let mockSearchParams = new URLSearchParams()

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}))

describe('Shop static generation and client referral handling', () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams()
  })

  afterEach(() => {
    cleanup()
  })

  describe('appendSharedByParam', () => {
    it('returns original href when referral is null', () => {
      expect(appendSharedByParam('/shop/standy-1', null)).toBe('/shop/standy-1')
    })

    it('appends encoded shared-by query parameter', () => {
      expect(appendSharedByParam('/shop/standy-1', '+91 98765 43210')).toBe(
        '/shop/standy-1?shared-by=%2B91%2098765%2043210',
      )
      expect(appendSharedByParam('/shop?sort=asc', '8085589371')).toBe(
        '/shop?sort=asc&shared-by=8085589371',
      )
    })
  })

  describe('ShopReferral client components', () => {
    const allowedOrderNumbers = [{ number: '8085589371', id: 'partner-1' }]

    it('preserves default links and fallback WhatsApp when no shared-by query param is present', () => {
      render(
        <ShopReferralProvider allowedOrderNumbers={allowedOrderNumbers}>
          <ReferralLink href="/shop/standy-1">View Product</ReferralLink>
          <ReferralProductOrderActions
            productTitle="Standy 1"
            priceInINR={49900}
            sku="STD-1"
            defaultWhatsapp="+911111111111"
            siteUrl="https://reviewnest.com"
            baseProductPath="/shop/standy-1"
            hasStock={true}
          />
          <ReferralFloatingWhatsAppSupport defaultWhatsapp="+911111111111" />
        </ShopReferralProvider>,
      )

      expect(screen.getByRole('link', { name: 'View Product' }).getAttribute('href')).toBe(
        '/shop/standy-1',
      )
      const orderLink = screen.getByRole('link', { name: /Place Order via WhatsApp/i })
      expect(orderLink.getAttribute('href')).toContain('https://wa.me/911111111111')
      const supportLink = screen.getByRole('link', {
        name: /Chat with ReviewNest support on WhatsApp/i,
      })
      expect(supportLink.getAttribute('href')).toContain('https://wa.me/911111111111')
    })

    it('hydrates valid shared-by referral into product links, order actions, and floating support', async () => {
      mockSearchParams = new URLSearchParams('shared-by=8085589371')

      render(
        <ShopReferralProvider allowedOrderNumbers={allowedOrderNumbers}>
          <ReferralLink href="/shop/standy-1">View Product</ReferralLink>
          <ReferralProductOrderActions
            productTitle="Standy 1"
            priceInINR={49900}
            sku="STD-1"
            defaultWhatsapp="+911111111111"
            siteUrl="https://reviewnest.com"
            baseProductPath="/shop/standy-1"
            hasStock={true}
          />
          <ReferralFloatingWhatsAppSupport defaultWhatsapp="+911111111111" />
        </ShopReferralProvider>,
      )

      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'View Product' }).getAttribute('href')).toBe(
          '/shop/standy-1?shared-by=8085589371',
        )
      })

      expect(screen.getByRole('link', { name: /Back to Shop/i }).getAttribute('href')).toBe(
        '/shop?shared-by=8085589371',
      )

      const orderHref = screen
        .getByRole('link', { name: /Place Order via WhatsApp/i })
        .getAttribute('href')
      expect(orderHref).toContain('https://wa.me/918085589371')
      expect(decodeURIComponent(orderHref || '')).toContain(
        'https://reviewnest.com/shop/standy-1?shared-by=8085589371',
      )

      const supportHref = screen
        .getByRole('link', { name: /Chat with ReviewNest support on WhatsApp/i })
        .getAttribute('href')
      expect(supportHref).toContain('https://wa.me/918085589371')
    })

    it('rejects unapproved or XSS shared-by values and keeps defaults', async () => {
      mockSearchParams = new URLSearchParams('shared-by=<script>alert(1)</script>')

      render(
        <ShopReferralProvider allowedOrderNumbers={allowedOrderNumbers}>
          <ReferralLink href="/shop/standy-1">View Product</ReferralLink>
          <ReferralFloatingWhatsAppSupport defaultWhatsapp="+911111111111" />
        </ShopReferralProvider>,
      )

      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'View Product' }).getAttribute('href')).toBe(
          '/shop/standy-1',
        )
      })
      expect(
        screen
          .getByRole('link', { name: /Chat with ReviewNest support on WhatsApp/i })
          .getAttribute('href'),
      ).toContain('https://wa.me/911111111111')
    })
  })

  describe('generateStaticParams and shop data helpers', () => {
    let payload: Payload
    let publishedId: string | null = null
    let draftId: string | null = null
    const uniqueSuffix = Date.now()
    const publishedSlug = `test-static-product-${uniqueSuffix}`
    const draftSlug = `test-draft-product-${uniqueSuffix}`

    it('generates static params only for published products and resolves by slug or id', async () => {
      const payloadConfig = await config
      payload = await getPayload({ config: payloadConfig })

      try {
        const published = await payload.create({
          collection: 'products',
          data: {
            title: `Test Static Product ${uniqueSuffix}`,
            slug: publishedSlug,
            _status: 'published',
            priceInINR: 49900,
          },
          context: { disableRevalidate: true },
          overrideAccess: true,
        })
        publishedId = published.id

        const draft = await payload.create({
          collection: 'products',
          data: {
            title: `Test Draft Product ${uniqueSuffix}`,
            slug: draftSlug,
            _status: 'draft',
            priceInINR: 29900,
          },
          context: { disableRevalidate: true },
          overrideAccess: true,
        })
        draftId = draft.id

        const [staticParams, helperSlugs, publishedList] = await Promise.all([
          generateStaticParams(),
          getPublishedProductSlugs(),
          getPublishedProducts(),
        ])

        expect(staticParams).toEqual(helperSlugs)
        expect(staticParams).toContainEqual({ slug: publishedSlug })
        expect(staticParams).not.toContainEqual({ slug: draftSlug })
        expect(publishedList.some((p) => p.id === publishedId)).toBe(true)
        expect(publishedList.some((p) => p.id === draftId)).toBe(false)

        const bySlug = await getProductBySlugOrId(publishedSlug)
        expect(bySlug?.id).toBe(publishedId)

        const byId = await getProductBySlugOrId(publishedId)
        expect(byId?.id).toBe(publishedId)

        const draftLookup = await getProductBySlugOrId(draftSlug)
        expect(draftLookup).toBeNull()

        const missingLookup = await getProductBySlugOrId('non-existent-slug-check')
        expect(missingLookup).toBeNull()
      } finally {
        if (publishedId) {
          await payload.delete({
            collection: 'products',
            id: publishedId,
            context: { disableRevalidate: true },
            overrideAccess: true,
          })
        }
        if (draftId) {
          await payload.delete({
            collection: 'products',
            id: draftId,
            context: { disableRevalidate: true },
            overrideAccess: true,
          })
        }
      }
    })
  })
})
