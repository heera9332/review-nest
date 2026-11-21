'use client'

import React, { useState } from 'react'
import { Package, ChevronLeft, ChevronRight, Eye } from 'lucide-react'

interface ProductGalleryProps {
  images: string[]
  title: string
  sku?: string | null
}

export function ProductGallery({ images, title, sku }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)

  // Ensure selectedIndex is within valid range
  const safeIndex =
    images.length > 0 && selectedIndex >= 0 && selectedIndex < images.length
      ? selectedIndex
      : 0

  const activeImage = images[safeIndex]

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedIndex((prev) => (prev + 1) % images.length)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Main Image Display */}
      <div className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-neutral-200/90 bg-neutral-100 shadow-xs flex items-center justify-center select-none">
        {activeImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={activeImage}
            src={activeImage}
            alt={`${title} - view ${safeIndex + 1}`}
            className="h-full w-full object-cover transition-opacity duration-200 animate-in fade-in-50"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-neutral-400">
            <Package className="h-16 w-16" />
            <span className="mt-2 text-sm">No photo available</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-4 left-4 flex gap-2 pointer-events-none">
          {sku && (
            <span className="rounded-md bg-white/95 backdrop-blur-xs px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-neutral-700 shadow-xs ring-1 ring-black/5">
              SKU: {sku}
            </span>
          )}
        </div>

        {/* Image Counter Badge (if multiple images) */}
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 rounded-md bg-black/60 backdrop-blur-xs px-2.5 py-1 text-xs font-medium text-white shadow-xs pointer-events-none">
            {safeIndex + 1} / {images.length}
          </div>
        )}

        {/* Previous / Next Arrows (visible if multiple images) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous product image"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-md backdrop-blur-xs transition-all hover:bg-white hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next product image"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-md backdrop-blur-xs transition-all hover:bg-white hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Gallery Thumbnails Strip */}
      {images.length > 1 && (
        <div
          role="tablist"
          aria-label="Product image thumbnails"
          className="flex items-center gap-3 overflow-x-auto p-2 scrollbar-thin"
        >
          {images.map((imgUrl, idx) => {
            const isSelected = idx === safeIndex
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Switch to image ${idx + 1}`}
                onClick={() => setSelectedIndex(idx)}
                className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-neutral-50 shadow-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 ring-2 ring-indigo-600 scale-[1.03] opacity-100'
                    : 'border-neutral-200/90 opacity-70 hover:opacity-100 hover:border-neutral-300'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`${title} thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {isSelected && (
                  <span className="absolute inset-0 bg-indigo-600/10 pointer-events-none" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
