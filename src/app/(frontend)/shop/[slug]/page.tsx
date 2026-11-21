import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Header } from '@/components/landing/Header'
import { Footer } from '@/components/landing/Footer'
import type { Product, Media } from '@/payload-types'
import { formatProductPrice, getProductImageUrl, getProductUrl } from '@/lib/ecommerce'
import {
  Package,
  ShieldCheck,
  Truck,
  RotateCcw,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Tag,
  Layers,
  Sparkles,
} from 'lucide-react'

interface ProductPageProps {
  params: Promise<{
    slug: string
  }>
}

export const dynamic = 'force-dynamic'

/**
 * Dynamic SSR SEO Metadata
 */
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  try {
    const res = await payload.find({
      collection: 'products',
      where: {
        or: [
          { slug: { equals: slug } },
          { id: { equals: slug } },
        ],
      },
      depth: 1,
      limit: 1,
      overrideAccess: true,
    })

    const product = res.docs[0] as Product | undefined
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
  } catch {
    return {
      title: 'ReviewNest Store',
    }
  }
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  // Find the product
  let product: Product | null = null
  let relatedProducts: Product[] = []

  try {
    const res = await payload.find({
      collection: 'products',
      where: {
        or: [
          { slug: { equals: slug } },
          { id: { equals: slug } },
        ],
      },
      depth: 2,
      limit: 1,
      overrideAccess: true,
    })

    if (res.docs.length > 0) {
      product = res.docs[0] as Product
    }

    // Fetch related products for the bottom carousel
    const relatedRes = await payload.find({
      collection: 'products',
      where: {
        and: [
          { _status: { equals: 'published' } },
          { id: { not_equals: product?.id || '' } },
        ],
      },
      limit: 3,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
    })
    relatedProducts = relatedRes.docs as Product[]
  } catch (err) {
    console.error('Error fetching product detail:', err)
  }

  if (!product) {
    notFound()
  }

  const featuredImgUrl = getProductImageUrl(product.featuredImage)
  const galleryItems = (product.gallery || [])
    .map((item) => (typeof item === 'object' && item && 'url' in item ? (item as Media).url : null))
    .filter((url): url is string => Boolean(url))

  const allImages = [
    ...(featuredImgUrl ? [featuredImgUrl] : []),
    ...galleryItems.filter((url) => url !== featuredImgUrl),
  ]

  const hasStock =
    product.inventory === undefined ||
    product.inventory === null ||
    product.inventory > 0

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* 1. Header with dynamic Standby Products Menu */}
      <Header />

      <main className="flex-grow py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-neutral-500">
            <Link href="/" className="hover:text-neutral-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 text-neutral-400" />
            <Link href="/shop" className="hover:text-neutral-900 transition-colors">
              Shop
            </Link>
            <ChevronRight className="h-3 w-3 text-neutral-400" />
            <span className="font-semibold text-neutral-800 truncate max-w-[200px] sm:max-w-md">
              {product.title}
            </span>
          </nav>

          {/* Product Hero Grid (WooCommerce style layout) */}
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Left: Gallery & Featured Image */}
            <div className="flex flex-col gap-4">
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-neutral-200/80 bg-neutral-100 shadow-xs flex items-center justify-center">
                {allImages.length > 0 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={allImages[0]}
                    alt={product.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-neutral-400">
                    <Package className="h-16 w-16" />
                    <span className="mt-2 text-sm">No photo available</span>
                  </div>
                )}

                {/* Badges */}
                <div className="absolute top-4 left-4 flex gap-2">
                  {product.sku && (
                    <span className="rounded-md bg-white/95 backdrop-blur-xs px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-neutral-700 shadow-xs ring-1 ring-black/5">
                      SKU: {product.sku}
                    </span>
                  )}
                </div>
              </div>

              {/* Gallery Thumbnails (if multiple images) */}
              {allImages.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  {allImages.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 shadow-xs ring-2 ring-transparent transition-all hover:ring-indigo-500"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={`${product.title} gallery thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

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
                  {formatProductPrice(product.priceInUSD)}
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

              {/* Key Features List */}
              <div className="mt-6 rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Product Highlights
                </h4>
                <ul className="mt-2.5 space-y-2 text-xs text-neutral-700">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Instant NFC tap opens your direct Google Review page</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>High-resolution dynamic QR code printed on acrylic</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>No subscription required for hardware standees</span>
                  </li>
                  {product.sku && (
                    <li className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-indigo-500 shrink-0" />
                      <span>Official Model SKU: <strong>{product.sku}</strong></span>
                    </li>
                  )}
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition-all hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  <span>Order Now</span>
                  <span className="text-indigo-200">•</span>
                  <span>{formatProductPrice(product.priceInUSD)}</span>
                </button>
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Shop</span>
                </Link>
              </div>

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
                <Link
                  href="/shop"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View all products &rarr;
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
                {relatedProducts.map((rel) => {
                  const relImg = getProductImageUrl(rel.featuredImage)
                  return (
                    <Link
                      key={rel.id}
                      href={getProductUrl(rel)}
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
                        {formatProductPrice(rel.priceInUSD)}
                      </p>
                    </Link>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}
