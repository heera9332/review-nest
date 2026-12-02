'use client'

import React, { createContext, Suspense, useContext, useEffect, useState } from 'react'
import Link, { type LinkProps } from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { ContactSetting } from '@/payload-types'
import { FloatingWhatsAppSupport } from '@/components/landing/FloatingWhatsAppSupport'
import { ProductOrderActions } from '@/components/shop/ProductOrderActions'
import {
  resolveValidSharedByNumber,
  type AllowedWhatsAppOrderNumber,
} from '@/lib/contact-utils'

interface ShopReferralContextValue {
  validatedReferral: string | null
}

const ShopReferralContext = createContext<ShopReferralContextValue>({
  validatedReferral: null,
})

/**
 * Appends a validated shared-by query parameter to an internal path if present.
 */
export function appendSharedByParam(href: string, referral: string | null): string {
  if (!referral) return href
  const separator = href.includes('?') ? '&' : '?'
  return `${href}${separator}shared-by=${encodeURIComponent(referral)}`
}

function SearchParamsReader({
  allowedOrderNumbers,
  onResolve,
}: {
  allowedOrderNumbers?: AllowedWhatsAppOrderNumber[] | null
  onResolve: (referral: string | null) => void
}) {
  const searchParams = useSearchParams()
  const candidate =
    searchParams.get('shared-by') ||
    searchParams.get('shared_by') ||
    searchParams.get('sharedBy')

  const validated = resolveValidSharedByNumber({
    candidate,
    allowedList: allowedOrderNumbers,
    defaultFallback: null,
  })

  useEffect(() => {
    onResolve(validated)
  }, [validated, onResolve])

  return null
}

export function ShopReferralProvider({
  allowedOrderNumbers,
  children,
}: {
  allowedOrderNumbers?: AllowedWhatsAppOrderNumber[] | null
  children: React.ReactNode
}) {
  const [validatedReferral, setValidatedReferral] = useState<string | null>(null)

  return (
    <ShopReferralContext.Provider value={{ validatedReferral }}>
      <Suspense fallback={null}>
        <SearchParamsReader
          allowedOrderNumbers={allowedOrderNumbers}
          onResolve={setValidatedReferral}
        />
      </Suspense>
      {children}
    </ShopReferralContext.Provider>
  )
}

export function useShopReferral(): string | null {
  return useContext(ShopReferralContext).validatedReferral
}

interface ReferralLinkProps extends Omit<LinkProps, 'href'> {
  href: string
  className?: string
  children: React.ReactNode
}

export function ReferralLink({ href, children, ...props }: ReferralLinkProps) {
  const validatedReferral = useShopReferral()
  const resolvedHref = appendSharedByParam(href, validatedReferral)

  return (
    <Link href={resolvedHref} {...props}>
      {children}
    </Link>
  )
}

interface ReferralProductOrderActionsProps {
  productTitle: string
  priceInINR?: number | null
  priceInUSD?: number | null
  sku?: string | null
  defaultWhatsapp?: string | null
  siteUrl: string
  baseProductPath: string
  hasStock: boolean
}

export function ReferralProductOrderActions({
  productTitle,
  priceInINR,
  priceInUSD,
  sku,
  defaultWhatsapp,
  siteUrl,
  baseProductPath,
  hasStock,
}: ReferralProductOrderActionsProps) {
  const validatedReferral = useShopReferral()
  const activeWhatsapp = validatedReferral || defaultWhatsapp || null
  const resolvedProductPath = appendSharedByParam(baseProductPath, validatedReferral)
  const fullProductUrl = `${siteUrl}${resolvedProductPath}`
  const backToShopUrl = appendSharedByParam('/shop', validatedReferral)

  return (
    <ProductOrderActions
      productTitle={productTitle}
      priceInINR={priceInINR}
      priceInUSD={priceInUSD}
      sku={sku}
      whatsapp={activeWhatsapp}
      productUrl={fullProductUrl}
      hasStock={hasStock}
      backToShopUrl={backToShopUrl}
    />
  )
}

export function ReferralFloatingWhatsAppSupport({
  contactSettings,
  defaultWhatsapp,
}: {
  contactSettings?: ContactSetting | null
  defaultWhatsapp?: string | null
}) {
  const validatedReferral = useShopReferral()

  return (
    <FloatingWhatsAppSupport
      contactSettings={contactSettings}
      whatsapp={validatedReferral || defaultWhatsapp || null}
    />
  )
}
