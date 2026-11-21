'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Plus,
  Minus,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { formatProductPrice } from '@/lib/ecommerce'
import { buildProductWhatsAppOrderUrl } from '@/lib/contact-utils'

interface ProductOrderActionsProps {
  productTitle: string
  priceInINR?: number | null
  priceInUSD?: number | null
  sku?: string | null
  whatsapp?: string | null
  productUrl: string
  hasStock: boolean
  backToShopUrl?: string
}

export function ProductOrderActions({
  productTitle,
  priceInINR,
  priceInUSD,
  sku,
  whatsapp,
  productUrl,
  hasStock,
  backToShopUrl = '/shop',
}: ProductOrderActionsProps) {
  const [quantity, setQuantity] = useState(1)
  const [customNote, setCustomNote] = useState('')
  const [isNoteOpen, setIsNoteOpen] = useState(false)

  // Prioritize INR pricing; fall back to USD amount if INR is not set
  const unitPrice =
    typeof priceInINR === 'number' && priceInINR !== null
      ? priceInINR
      : typeof priceInUSD === 'number' && priceInUSD !== null
        ? priceInUSD
        : null

  const currency = 'INR'
  const totalPriceFormatted =
    unitPrice !== null
      ? formatProductPrice(unitPrice * quantity, currency)
      : formatProductPrice(null, currency)

  // Construct WhatsApp URL
  const whatsappOrderUrl = buildProductWhatsAppOrderUrl({
    whatsapp,
    productTitle,
    priceFormatted: totalPriceFormatted,
    sku,
    quantity,
    productUrl,
    note: customNote.trim() || undefined,
  })

  return (
    <div className="mt-8 flex flex-col gap-4 border-t border-neutral-100 pt-6">
      {/* Quantity & Total Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500">
            Quantity
          </label>
          <div className="mt-1.5 flex items-center rounded-xl border border-neutral-200 bg-neutral-50/70 p-1">
            <button
              type="button"
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-neutral-700 shadow-xs transition-colors hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-sm font-bold text-neutral-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((prev) => Math.min(99, prev + 1))}
              disabled={quantity >= 99}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-neutral-700 shadow-xs transition-colors hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="text-right">
          <span className="block text-xs font-medium text-neutral-500">Total Price</span>
          <span className="text-2xl font-black text-indigo-600">
            {totalPriceFormatted}
          </span>
        </div>
      </div>

      {/* Optional Note / Customization Toggle */}
      <div>
        {!isNoteOpen ? (
          <button
            type="button"
            onClick={() => setIsNoteOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>+ Add business name or Google review link (optional)</span>
          </button>
        ) : (
          <div className="rounded-xl border border-neutral-200/90 bg-neutral-50/60 p-3 animate-in fade-in-0 duration-150">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-700">
                Custom details for standee programming
              </label>
              <button
                type="button"
                onClick={() => {
                  setCustomNote('')
                  setIsNoteOpen(false)
                }}
                className="text-[11px] text-neutral-400 hover:text-neutral-700"
              >
                Cancel
              </button>
            </div>
            <textarea
              rows={2}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g. Business Name: Apex Wellness, Google link: https://g.page/..."
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white p-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        {/* WhatsApp Order Button */}
        <a
          href={whatsappOrderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:scale-[1.01] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          <WhatsAppIcon className="h-5 w-5 fill-current shrink-0" />
          <span>{hasStock ? 'Place Order via WhatsApp' : 'Pre-Order via WhatsApp'}</span>
          <span className="text-emerald-200 font-normal">•</span>
          <span className="font-extrabold">{totalPriceFormatted}</span>
        </a>

        {/* Back to Shop */}
        <Link
          href={backToShopUrl}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-4 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shop</span>
        </Link>
      </div>

      {/* Reassurance text */}
      <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
        <span>
          Orders are sent directly to our verified WhatsApp support
          {whatsapp ? ` (${whatsapp})` : ''} with item details pre-filled.
        </span>
      </div>
    </div>
  )
}
