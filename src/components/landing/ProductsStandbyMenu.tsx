'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
  ShoppingBag,
  ChevronDown,
  ArrowRight,
  Package,
  Sparkles,
  Tag,
} from 'lucide-react'
import type { Product } from '@/payload-types'
import { formatProductPrice, getProductImageUrl, getProductUrl } from '@/lib/ecommerce'

interface ProductsStandbyMenuProps {
  products: Product[]
}

export function ProductsStandbyMenu({ products }: ProductsStandbyMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setIsOpen(true)
  }

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false)
    }, 200)
  }

  return (
    <div
      ref={menuRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="group inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-neutral-700 transition-colors duration-150 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
      >
        <ShoppingBag className="h-4 w-4 text-neutral-500 transition-colors group-hover:text-indigo-600" />
        <span>Shop</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-neutral-400 transition-transform duration-200 group-hover:text-indigo-600 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Standby Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-1/2 z-50 mt-2 w-[560px] -translate-x-1/2 transform rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-2xl shadow-indigo-950/10 ring-1 ring-black/5 animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Header Banner */}
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  ReviewNest Store
                </p>
                <p className="text-sm font-bold text-neutral-900">
                  NFC Standees, QR Kits & Add-ons
                </p>
              </div>
            </div>
            <Link
              href="/shop"
              onClick={() => setIsOpen(false)}
              className="group inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Browse All
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Dynamic Products Grid */}
          <div className="py-3">
            {products.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {products.slice(0, 6).map((product) => {
                  const imageUrl = getProductImageUrl(product.featuredImage)
                  const productUrl = getProductUrl(product)
                  const hasStock =
                    product.inventory === undefined ||
                    product.inventory === null ||
                    product.inventory > 0

                  return (
                    <Link
                      key={product.id}
                      href={productUrl}
                      onClick={() => setIsOpen(false)}
                      className="group flex items-start gap-3 rounded-xl p-2.5 transition-all duration-150 hover:bg-neutral-50 hover:shadow-xs border border-transparent hover:border-neutral-200/80"
                    >
                      {/* Product Thumbnail */}
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-neutral-100 border border-neutral-200/60">
                        {imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageUrl}
                            alt={product.title}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-neutral-400 group-hover:text-indigo-500 transition-colors" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex flex-1 flex-col min-w-0">
                        <p className="truncate text-sm font-semibold text-neutral-900 group-hover:text-indigo-600 transition-colors">
                          {product.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className="font-bold text-indigo-600">
                            {formatProductPrice(product.priceInINR ?? product.priceInUSD, 'INR')}
                          </span>
                          {product.sku && (
                            <span className="truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
                              {product.sku}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-500">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              hasStock ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          <span>{hasStock ? 'Available' : 'Limited stock'}</span>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
                  <Package className="h-6 w-6" />
                </div>
                <p className="mt-2 text-sm font-semibold text-neutral-800">
                  Products Catalog Loading
                </p>
                <p className="mt-1 max-w-xs text-xs text-neutral-500">
                  Explore our standees, printable cards, and physical review kits in the online store.
                </p>
                <Link
                  href="/shop"
                  onClick={() => setIsOpen(false)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
                >
                  Visit Shop Catalog
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>

          {/* Footer Bar */}
          <div className="flex items-center justify-between rounded-xl bg-neutral-50 px-3.5 py-2.5 border border-neutral-100">
            <div className="flex items-center gap-1.5 text-xs text-neutral-600">
              <Tag className="h-3.5 w-3.5 text-indigo-500" />
              <span>Explore physical NFC standees & review collection accessories</span>
            </div>
            <Link
              href="/shop"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-neutral-900 shadow-xs ring-1 ring-neutral-200 hover:bg-neutral-50"
            >
              Open Shop &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
