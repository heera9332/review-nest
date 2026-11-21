import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Header } from '@/components/landing/Header'
import { Footer } from '@/components/landing/Footer'
import { getContactSettings, resolveValidSharedByNumber } from '@/lib/contact'
import type { Product } from '@/payload-types'
import { formatProductPrice, getProductImageUrl, getProductUrl } from '@/lib/ecommerce'
import {
  ShoppingBag,
  Package,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Check,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Shop — Official ReviewNest Store',
  description:
    'Discover physical NFC Google review standees, smart QR cards, and digital accessories to maximize your customer reviews.',
}

interface ShopPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const rawSharedBy =
    resolvedSearchParams['shared-by'] ||
    resolvedSearchParams.shared_by ||
    resolvedSearchParams.sharedBy
  const candidateSharedBy = Array.isArray(rawSharedBy) ? rawSharedBy[0] : rawSharedBy

  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  let products: Product[] = []
  const contactSettings = await getContactSettings()

  // Validate shared-by candidate strictly against internal team whitelist
  const validatedSharedBy = resolveValidSharedByNumber({
    candidate: candidateSharedBy,
    allowedList: contactSettings?.whatsappOrderNumber,
    defaultFallback: null,
  })
  try {
    const res = await payload.find({
      collection: 'products',
      where: {
        _status: { equals: 'published' },
      },
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
    })
    products = res.docs as Product[]
  } catch (err) {
    console.error('Failed to fetch products for Shop page:', err)
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* 1. Header with dynamic Standby Products Menu */}
      <Header />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-neutral-200/80 bg-neutral-50/60 py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                <Sparkles className="h-3.5 w-3.5" />
                Review Collection Hardware & Kits
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl">
                ReviewNest Official Store
              </h1>
              <p className="mt-4 text-base leading-relaxed text-neutral-600 sm:text-lg">
                High-impact NFC acrylic standees, branded QR counter displays, and digital kits
                engineered to capture 5-star Google reviews on the spot.
              </p>
            </div>

            {/* Feature Perks Bar */}
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
              <div className="flex items-center gap-3 rounded-xl border border-neutral-200/70 bg-white p-4 shadow-xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900">Global Delivery</h4>
                  <p className="text-xs text-neutral-500">Fast doorstep shipping worldwide</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-neutral-200/70 bg-white p-4 shadow-xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900">Programmed & Ready</h4>
                  <p className="text-xs text-neutral-500">Pre-linked to your Google Review page</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-neutral-200/70 bg-white p-4 shadow-xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900">Premium Acrylic Build</h4>
                  <p className="text-xs text-neutral-500">Durable, waterproof counter displays</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Referral Partner Notification Banner if valid shared-by link used */}
        {validatedSharedBy && (
          <div className="border-b border-emerald-100 bg-emerald-50/70 py-2.5">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-xs font-medium text-emerald-900 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  Ordering through verified team partner: <strong>{validatedSharedBy}</strong>
                </span>
              </div>
              <span className="text-[11px] text-emerald-700 hidden sm:inline">
                Your order queries will be routed directly to this team number.
              </span>
            </div>
          </div>
        )}

        {/* Product Catalog Section */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-neutral-200">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                  All Products
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Showing {products.length} {products.length === 1 ? 'product' : 'products'} in stock
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700">
                  Currency: USD ($)
                </span>
              </div>
            </div>

            {/* Products Grid */}
            {products.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => {
                  const imageUrl = getProductImageUrl(product.featuredImage)
                  const baseProductUrl = getProductUrl(product)
                  const productUrl = validatedSharedBy
                    ? `${baseProductUrl}?shared-by=${encodeURIComponent(validatedSharedBy)}`
                    : baseProductUrl
                  const hasStock =
                    product.inventory === undefined ||
                    product.inventory === null ||
                    product.inventory > 0

                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-xl hover:shadow-neutral-950/5"
                    >
                      {/* Product Image Link */}
                      <Link
                        href={productUrl}
                        className="relative flex aspect-4/3 w-full items-center justify-center overflow-hidden bg-neutral-100"
                      >
                        {imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageUrl}
                            alt={product.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-neutral-400">
                            <Package className="h-12 w-12" />
                            <span className="mt-2 text-xs">No image provided</span>
                          </div>
                        )}

                        {/* Top Badges */}
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          {product.sku && (
                            <span className="rounded-md bg-white/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-neutral-700 shadow-xs">
                              {product.sku}
                            </span>
                          )}
                        </div>

                        <div className="absolute top-3 right-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium backdrop-blur-xs shadow-xs ${
                              hasStock
                                ? 'bg-emerald-50/90 text-emerald-700 ring-1 ring-emerald-600/20'
                                : 'bg-amber-50/90 text-amber-700 ring-1 ring-amber-600/20'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                hasStock ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            {hasStock ? 'In Stock' : 'Low Stock'}
                          </span>
                        </div>
                      </Link>

                      {/* Content */}
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-base font-bold text-neutral-900 group-hover:text-indigo-600 transition-colors">
                          <Link href={productUrl}>{product.title}</Link>
                        </h3>

                        {product.shortDescription && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-600">
                            {product.shortDescription}
                          </p>
                        )}

                        <div className="mt-auto pt-4 flex items-center justify-between border-t border-neutral-100">
                          <div>
                            <span className="text-xs text-neutral-400 block">Price</span>
                            <span className="text-lg font-extrabold text-indigo-600">
                              {formatProductPrice(product.priceInINR ?? product.priceInUSD, 'INR')}
                            </span>
                          </div>

                          <Link
                            href={productUrl}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-600"
                          >
                            <span>View Product</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              /* Empty State */
              <div className="my-12 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-neutral-50/50 p-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <ShoppingBag className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-neutral-900">
                  No products published yet
                </h3>
                <p className="mt-2 max-w-md text-sm text-neutral-600">
                  Products created and published in your Payload CMS Admin Panel under{' '}
                  <code className="rounded bg-neutral-200/70 px-1.5 py-0.5 text-xs text-neutral-800">
                    Ecommerce &gt; Products
                  </code>{' '}
                  will automatically appear here with SSR support.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
                  >
                    Create Product in Admin
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer contactSettings={contactSettings} />
    </div>
  )
}
