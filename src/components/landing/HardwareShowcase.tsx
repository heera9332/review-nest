import React from 'react'
import Link from 'next/link'
import { ArrowRight, Nfc, QrCode, Package, Sparkles, CheckCircle2 } from 'lucide-react'
import type { Product } from '@/payload-types'
import { getProductDisplayPrice, getProductImageUrl, getProductUrl } from '@/lib/ecommerce'
import { Reveal } from './Reveal'

interface HardwareShowcaseProps {
  products: Product[]
}

const CURATED_KITS = [
  {
    title: 'NFC Acrylic Google Review Standee',
    subtitle: 'Tap-to-review NFC chip + high-contrast dynamic QR code',
    badge: 'Bestseller',
    tag: 'Countertop Acrylic',
  },
  {
    title: 'Smart Review Tap Card (Pack of 3)',
    subtitle: 'Pocket-sized NFC cards for waiters, technicians, and field teams',
    badge: 'Field Ready',
    tag: 'Matte PVC Card',
  },
  {
    title: 'Tabletop Tent QR Plaque',
    subtitle: 'Waterproof multi-table display pre-linked to your ReviewNest slug',
    badge: 'Hospitality',
    tag: 'Zero Battery Needed',
  },
]

export function HardwareShowcase({ products }: HardwareShowcaseProps) {
  const featuredProducts = products.slice(0, 3)

  return (
    <section className="border-t border-neutral-200/70 bg-neutral-50/60 py-20 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-2xs">
              <Nfc className="h-3.5 w-3.5" />
              ReviewNest Official Hardware Store
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
              Capture Reviews Right at the Counter
            </h2>
            <p className="mt-3 text-base text-neutral-600">
              Pair your digital review page with pre-programmed NFC acrylic standees and QR tap
              cards from our store—ready out of the box with{' '}
              <code className="rounded bg-neutral-200/70 px-1.5 py-0.5 font-mono text-xs text-neutral-800">
                ?source=qr
              </code>{' '}
              scan tracking.
            </p>
          </div>

          <Link
            href="/shop"
            className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-neutral-800"
          >
            <span>Browse Full Store</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Reveal>

        {featuredProducts.length > 0 ? (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredProducts.map((product, idx) => {
              const imgUrl = getProductImageUrl(product.featuredImage)
              const href = getProductUrl(product)
              const price = getProductDisplayPrice(product)

              return (
                <Reveal key={product.id} delayMs={idx * 80} className="h-full">
                  <Link
                    href={href}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                      {imgUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgUrl}
                          alt={product.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-neutral-100">
                          <Package className="h-12 w-12 text-indigo-400" />
                        </div>
                      )}
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-xs backdrop-blur-xs">
                        <Sparkles className="h-3 w-3 text-indigo-600" />
                        Pre-linked Hardware
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h3 className="text-base font-semibold text-neutral-900 group-hover:text-indigo-600 transition-colors">
                          {product.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-neutral-500">
                          Pre-configured with your ReviewNest destination link &amp; QR analytics.
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4">
                        <span className="text-base font-bold text-neutral-900">
                          {price.formatted}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                          View Kit
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              )
            })}
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {CURATED_KITS.map((kit, idx) => (
              <Reveal key={kit.title} delayMs={idx * 80} className="h-full">
                <Link
                  href="/shop"
                  className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                        {idx === 2 ? <QrCode className="h-5 w-5" /> : <Nfc className="h-5 w-5" />}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {kit.badge}
                      </span>
                    </div>

                    <h3 className="mt-5 text-base font-semibold text-neutral-900 group-hover:text-indigo-600 transition-colors">
                      {kit.title}
                    </h3>
                    <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{kit.subtitle}</p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-neutral-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {kit.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                      Order in Shop
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
