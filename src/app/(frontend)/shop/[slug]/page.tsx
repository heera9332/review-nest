import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Header } from '@/components/landing/Header'
import { Footer } from '@/components/landing/Footer'
import { getContactSettings } from '@/lib/contact'
import {
  getProductBySlugOrId,
  getPublishedProductSlugs,
  getRelatedProducts,
} from '@/lib/shop'
import { ProductGallery } from '@/components/shop/ProductGallery'
import {
  ShopReferralProvider,
  ReferralLink,
  ReferralProductOrderActions,
  ReferralFloatingWhatsAppSupport,
} from '@/components/shop/ShopReferral'
import { formatProductPrice, getProductImageUrl, getProductUrl } from '@/lib/ecommerce'
import {
  Package,
  ShieldCheck,
  Truck,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  Tag,
  Sparkles,
} from 'lucide-react'

interface ProductPageProps {
  params: Promise<{
    slug: string
  }>
}

export const dynamicParams = true
export const revalidate = 3600

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  return getPublishedProductSlugs()
}

/**
 * Static/ISR SEO Metadata
 */
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlugOrId(slug)

  if (!product) {
    return {
      title: 'Product Not Found — ReviewNest Store',
    }
  }

  const title = product.meta?.title || `${product.title} — ReviewNest Store`
  const description =
    product.meta?.description ||
    product.shortDescription ||
    `Order ${product.title} from the official ReviewNest store.`
  const imageUrl = getProductImageUrl(product.featuredImage)

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
  }
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params

  const [contactSettings, product] = await Promise.all([
    getContactSettings(),
    getProductBySlugOrId(slug),
  ])

  if (!product) {
    notFound()
  }

  const relatedProducts = await getRelatedProducts(product.id, 3)

  // Primary store WhatsApp fallback
  const defaultFallbackNumber =
    contactSettings?.whatsapp ||
    contactSettings?.whatsappOrderNumber?.[0]?.number ||
    contactSettings?.phone ||
    null

  const featuredImgUrl = getProductImageUrl(product.featuredImage)
  const galleryItems = (product.gallery || [])
    .map((item) => {
      if (typeof item === 'object' && item !== null) {
        if ('url' in item && typeof item.url === 'string') return item.url
        if ('thumbnailURL' in item && typeof item.thumbnailURL === 'string') return item.thumbnailURL
      }
      return null
    })
    .filter((url): url is string => Boolean(url))

  const allImages = Array.from(
    new Set([
      ...(featuredImgUrl ? [featuredImgUrl] : []),
      ...galleryItems,
    ])
  )

  const hasStock =
    product.inventory === undefined ||
    product.inventory === null ||
    product.inventory > 0

  const siteUrl = (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '')
  const baseProductPath = getProductUrl(product)

  return (
    <ShopReferralProvider allowedOrderNumbers={contactSettings?.whatsappOrderNumber}>
      <div className="flex min-h-screen flex-col bg-white text-neutral-900">
        {/* 1. Header with dynamic Standby Products Menu */}
        <Header skipAuth />

        <main className="flex-grow py-8 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Breadcrumb Navigation */}
            <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-neutral-500">
              <Link href="/" className="hover:text-neutral-900 transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3 w-3 text-neutral-400" />
              <ReferralLink href="/shop" className="hover:text-neutral-900 transition-colors">
                Shop
              </ReferralLink>
              <ChevronRight className="h-3 w-3 text-neutral-400" />
              <span className="font-semibold text-neutral-800 truncate max-w-[200px] sm:max-w-md">
                {product.title}
              </span>
            </nav>

          {/* Product Hero Grid (WooCommerce style layout) */}
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Left: Interactive Gallery & Featured Image */}
            <ProductGallery
              images={allImages}
              title={product.title}
              sku={product.sku}
            />

            {/* Right: Product Details & Actions */}
            <div className="flex flex-col">
              {/* Category / Collection Tag */}
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                <Sparkles className="h-3.5 w-3.5" />
                <span>ReviewNest Hardware</span>
              </div>

              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                {product.title}
              </h1>

              {/* Price & Stock Row */}
              <div className="mt-4 flex items-center gap-4 border-b border-neutral-100 pb-4">
                <span className="text-3xl font-black text-indigo-600">
                  {formatProductPrice(product.priceInINR ?? product.priceInUSD, 'INR')}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    hasStock
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      hasStock ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {hasStock ? 'In Stock — Ready to ship' : 'Backorder / Limited'}
                </span>
              </div>

              {/* Short Description */}
              {product.shortDescription && (
                <div className="mt-4 text-sm leading-relaxed text-neutral-600">
                  <p>{product.shortDescription}</p>
                </div>
              )}

              {/* Dynamic Key Features List */}
              {(() => {
                const dynamicFeatures =
                  product.features && product.features.length > 0
                    ? product.features
                        .map((f) => (typeof f === 'object' && f && 'feature' in f ? f.feature : null))
                        .filter((f): f is string => Boolean(f))
                    : [
                        'Instant NFC tap opens your direct Google Review page',
                        'High-resolution dynamic QR code printed on acrylic',
                        'No subscription required for hardware standees',
                      ]

                if (dynamicFeatures.length === 0 && !product.sku) return null

                return (
                  <div className="mt-6 rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      Key Features &amp; Highlights
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs text-neutral-700">
                      {dynamicFeatures.map((featureText, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{featureText}</span>
                        </li>
                      ))}
                      {product.sku && (
                        <li className="flex items-center gap-2">
                          <Tag className="h-4 w-4 text-indigo-500 shrink-0" />
                          <span>
                            Official Model SKU: <strong>{product.sku}</strong>
                          </span>
                        </li>
                      )}
                    </ul>
                  </div>
                )
              })()}

              {/* Action Buttons with WhatsApp Order Support */}
              <ReferralProductOrderActions
                productTitle={product.title}
                priceInINR={product.priceInINR}
                priceInUSD={product.priceInUSD}
                sku={product.sku}
                defaultWhatsapp={defaultFallbackNumber}
                siteUrl={siteUrl}
                baseProductPath={baseProductPath}
                hasStock={hasStock}
              />

              {/* Trust badges */}
              <div className="mt-8 grid grid-cols-3 gap-2 border-t border-neutral-100 pt-6 text-center text-xs text-neutral-500">
                <div className="flex flex-col items-center gap-1">
                  <Truck className="h-4 w-4 text-indigo-600" />
                  <span>Doorstep Delivery</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                  <span>Pre-Programmed</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <RotateCcw className="h-4 w-4 text-indigo-600" />
                  <span>Quality Guarantee</span>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products Section */}
          {relatedProducts.length > 0 && (
            <div className="mt-20 border-t border-neutral-200 pt-12">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-neutral-900">More From Our Store</h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    Pair your display with additional review accessories
                  </p>
                </div>
                <ReferralLink
                  href="/shop"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View all products &rarr;
                </ReferralLink>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-4">
                {relatedProducts.map((rel) => {
                  const relImg = getProductImageUrl(rel.featuredImage)
                  const relBaseUrl = getProductUrl(rel)

                  return (
                    <ReferralLink
                      key={rel.id}
                      href={relBaseUrl}
                      className="group flex flex-col rounded-xl border border-neutral-200 bg-white p-4 shadow-xs hover:border-neutral-300 hover:shadow-md transition-all"
                    >
                      <div className="aspect-4/3 w-full rounded-lg bg-neutral-100 overflow-hidden flex items-center justify-center">
                        {relImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={relImg}
                            alt={rel.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <Package className="h-8 w-8 text-neutral-400" />
                        )}
                      </div>
                      <h4 className="mt-3 font-semibold text-sm text-neutral-900 group-hover:text-indigo-600 truncate">
                        {rel.title}
                      </h4>
                      <p className="mt-1 font-bold text-sm text-indigo-600">
                        {formatProductPrice(rel.priceInINR ?? rel.priceInUSD, 'INR')}
                      </p>
                    </ReferralLink>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <Footer contactSettings={contactSettings} />

      {/* Floating WhatsApp Support */}
      <ReferralFloatingWhatsAppSupport
        contactSettings={contactSettings}
        defaultWhatsapp={defaultFallbackNumber}
      />
    </div>
    </ShopReferralProvider>
  )
}
