'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  Weight,
} from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { buildWhatsAppSupportUrl } from '@/lib/contact-utils'
import {
  TRACKING_PROGRESS_STEPS,
  buildTrackOrderPath,
  getProgressStepIndex,
  getStatusTone,
  sanitizeTrackingQuery,
  type OrderTrackingApiResponse,
  type TrackQueryMode,
  type TrackingStatusTone,
} from '@/lib/order-tracking'

interface OrderTrackerProps {
  supportWhatsapp?: string | null
}

const TONE_BADGE_CLASSES: Record<TrackingStatusTone, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  info: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  neutral: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
}

const TONE_DOT_CLASSES: Record<TrackingStatusTone, string> = {
  success: 'bg-emerald-500',
  info: 'bg-indigo-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  neutral: 'bg-neutral-400',
}

function formatOrderDate(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatTimestamp(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function parseMode(raw?: string | null): TrackQueryMode {
  const normalized = (raw || '').trim().toLowerCase()
  if (normalized === 'cnno' || normalized === 'reference') return normalized
  return 'auto'
}

export function OrderTracker({ supportWhatsapp }: OrderTrackerProps) {
  const searchParams = useSearchParams()
  const initialId = searchParams.get('id') || searchParams.get('query') || ''
  const initialMode = parseMode(searchParams.get('type'))

  const [inputValue, setInputValue] = useState(initialId)
  const [mode, setMode] = useState<TrackQueryMode>(initialMode)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [result, setResult] = useState<OrderTrackingApiResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  const performLookup = useCallback(
    async (rawQuery: string, queryMode: TrackQueryMode, syncUrl = true) => {
      const cleaned = sanitizeTrackingQuery(rawQuery)
      if (!cleaned) {
        setErrorMessage('Please enter your Order Number or DTDC Tracking / AWB Number.')
        setResult(null)
        setHasSearched(false)
        return
      }

      setLoading(true)
      setErrorMessage(null)
      setHasSearched(true)

      if (syncUrl && typeof window !== 'undefined') {
        const nextUrl = new URL(buildTrackOrderPath(cleaned), window.location.origin)
        if (queryMode !== 'auto') {
          nextUrl.searchParams.set('type', queryMode)
        }
        window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}`)
      }

      try {
        const params = new URLSearchParams({ query: cleaned })
        if (queryMode !== 'auto') {
          params.set('type', queryMode)
        }
        const res = await fetch(`/api/orders/track?${params.toString()}`, {
          cache: 'no-store',
        })
        const data = (await res.json()) as OrderTrackingApiResponse

        if (!res.ok || !data.ok) {
          setResult(null)
          setErrorMessage(
            data.error ||
              data.message ||
              'No shipment or order found for that tracking number. Please double-check and try again.',
          )
          return
        }

        setResult(data)
      } catch {
        setResult(null)
        setErrorMessage('Unable to reach our tracking service right now. Please try again shortly.')
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (initialId.trim()) {
      void performLookup(initialId, initialMode, false)
    }
    // Run once on initial mount for deep-linked URLs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void performLookup(inputValue, mode, true)
  }

  const handleCopyShareLink = async () => {
    const targetId =
      result?.tracking?.shipmentNo ||
      result?.order?.trackingNumber ||
      result?.order?.orderNumber ||
      result?.query ||
      inputValue
    if (!targetId || typeof window === 'undefined') return
    const url = `${window.location.origin}${buildTrackOrderPath(targetId)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // No-op if clipboard is blocked
    }
  }

  const tracking = result?.tracking ?? null
  const order = result?.order ?? null
  const activeStage = tracking?.stage ?? 'order_placed'
  const activeStepIndex = getProgressStepIndex(activeStage)
  const statusTone = getStatusTone(tracking?.status || order?.trackingStatus, activeStage)

  const supportQueryRef =
    order?.orderNumber || tracking?.shipmentNo || order?.trackingNumber || result?.query || ''
  const supportUrl = buildWhatsAppSupportUrl({
    whatsapp: supportWhatsapp,
    message: supportQueryRef
      ? `Hello ReviewNest Support! I need help tracking my order (${supportQueryRef}).`
      : 'Hello ReviewNest Support! I need help tracking my order.',
  })

  return (
    <div className="mx-auto w-full max-w-4xl">
      {/* Search Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm sm:p-7"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="tracking-query-input"
              className="text-sm font-bold text-neutral-900"
            >
              Enter Order Number or DTDC AWB / Consignment Number
            </label>

            <div
              className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-xs font-medium"
              role="group"
              aria-label="Tracking lookup mode"
            >
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'cnno', label: 'AWB / CN No.' },
                  { id: 'reference', label: 'Reference No.' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMode(option.id)}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    mode === option.id
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                id="tracking-query-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="e.g. RN-261224-ABCD or 7D111521048"
                autoComplete="off"
                className="w-full rounded-xl border border-neutral-300 bg-white py-3.5 pr-4 pl-10 text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Tracking...</span>
                </>
              ) : (
                <>
                  <span>Track Order</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-neutral-500">
            Find your Order Number or DTDC AWB number in your WhatsApp order confirmation message.
          </p>
        </div>
      </form>

      {/* Error State */}
      {errorMessage && !loading && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold text-rose-900">Unable to find tracking details</p>
              <p className="mt-0.5 text-xs text-rose-700">{errorMessage}</p>
            </div>
          </div>
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 fill-current" />
            <span>Ask Support</span>
          </a>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="mt-8 space-y-6">
          {/* Informational / Status Notice Banner */}
          {result.message && (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 text-xs sm:text-sm ${
                result.cached
                  ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                  : 'border-indigo-200 bg-indigo-50/70 text-indigo-900'
              }`}
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{result.message}</p>
            </div>
          )}

          {/* External Courier Tracking Card */}
          {order?.courierProvider === 'other' && order.trackingUrl && (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-neutral-900">
                  Track on Courier Website
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Tracking Number:{' '}
                  <span className="font-mono font-semibold text-neutral-900">
                    {order.trackingNumber || order.orderNumber || 'Provided externally'}
                  </span>
                </p>
              </div>
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-600 transition-colors"
              >
                <span>Open Tracking Link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Live DTDC Shipment Summary Card */}
          {tracking && (
            <section className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm">
              {/* Top Bar */}
              <div className="flex flex-col gap-4 border-b border-neutral-100 bg-neutral-50/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${TONE_BADGE_CLASSES[statusTone]}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT_CLASSES[statusTone]}`} />
                      {tracking.status}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-600 ring-1 ring-neutral-200">
                      DTDC Express
                    </span>
                    {result.cached && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Last Synced
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs text-neutral-600">
                    {tracking.shipmentNo && (
                      <span>
                        AWB / CN No:{' '}
                        <strong className="font-mono text-sm text-neutral-900">
                          {tracking.shipmentNo}
                        </strong>
                      </span>
                    )}
                    {(order?.orderNumber || tracking.refNo) && (
                      <span>
                        Reference:{' '}
                        <strong className="font-mono text-neutral-900">
                          {order?.orderNumber || tracking.refNo}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied Link</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Share Link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void performLookup(result.query, mode, false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="border-b border-neutral-100 p-5 sm:p-6">
                {(activeStage === 'exception' || activeStage === 'rto') && (
                  <div
                    className={`mb-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                      activeStage === 'rto'
                        ? 'border-rose-200 bg-rose-50 text-rose-800'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {activeStage === 'rto' ? (
                      <RotateCcw className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {activeStage === 'rto'
                        ? `Shipment is being returned to origin${tracking.rtoNumber ? ` (RTO No: ${tracking.rtoNumber})` : ''}.`
                        : `Delivery exception: ${tracking.status}${tracking.remarks ? ` — ${tracking.remarks}` : ''}`}
                    </span>
                  </div>
                )}

                <ol className="grid grid-cols-2 gap-4 sm:grid-cols-5 sm:gap-2">
                  {TRACKING_PROGRESS_STEPS.map((step, idx) => {
                    const isCompleted =
                      activeStage === 'delivered' ? true : idx < activeStepIndex
                    const isCurrent =
                      activeStage !== 'delivered' && idx === activeStepIndex

                    return (
                      <li key={step.id} className="flex flex-col items-start sm:items-center sm:text-center">
                        <div className="flex items-center gap-2 sm:flex-col">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                              isCompleted
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : isCurrent
                                  ? activeStage === 'exception'
                                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                                    : activeStage === 'rto'
                                      ? 'border-rose-500 bg-rose-50 text-rose-700'
                                      : 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                  : 'border-neutral-200 bg-white text-neutral-400'
                            }`}
                          >
                            {isCompleted ? <Check className="h-4 w-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              isCompleted || isCurrent ? 'text-neutral-900' : 'text-neutral-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>

              {/* Route & Shipment Specs */}
              <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 sm:p-6">
                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    <MapPin className="h-3 w-3" />
                    Route
                  </span>
                  <p className="mt-1 text-sm font-bold text-neutral-900">
                    {tracking.origin || 'Origin'} → {tracking.destination || 'Destination'}
                  </p>
                </div>

                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    <Calendar className="h-3 w-3" />
                    Expected Delivery
                  </span>
                  <p className="mt-1 text-sm font-bold text-neutral-900">
                    {tracking.revisedExpectedDeliveryDateFormatted ||
                      tracking.expectedDeliveryDateFormatted ||
                      '—'}
                  </p>
                  {tracking.revisedExpectedDeliveryDateFormatted &&
                    tracking.expectedDeliveryDateFormatted &&
                    tracking.revisedExpectedDeliveryDateFormatted !==
                      tracking.expectedDeliveryDateFormatted && (
                      <p className="text-[11px] text-neutral-500 line-through">
                        {tracking.expectedDeliveryDateFormatted}
                      </p>
                    )}
                </div>

                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    <Clock className="h-3 w-3" />
                    Booked On
                  </span>
                  <p className="mt-1 text-sm font-bold text-neutral-900">
                    {tracking.bookedDateFormatted || '—'}
                  </p>
                  {tracking.bookedTimeFormatted && (
                    <p className="text-[11px] text-neutral-500">{tracking.bookedTimeFormatted}</p>
                  )}
                </div>

                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    <Weight className="h-3 w-3" />
                    Parcel Details
                  </span>
                  <p className="mt-1 text-sm font-bold text-neutral-900">
                    {[
                      tracking.pieces
                        ? `${tracking.pieces} ${tracking.pieces === '1' ? 'piece' : 'pieces'}`
                        : null,
                      tracking.weight
                        ? `${tracking.weight} ${tracking.weightUnit || 'KG'}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </p>
                  {(tracking.serviceType || tracking.product) && (
                    <p className="text-[11px] text-neutral-500">
                      {tracking.serviceType || tracking.product}
                    </p>
                  )}
                </div>
              </div>

              {/* Delivery Confirmation / Latest Remarks Footer */}
              {(tracking.remarks || tracking.noOfAttempts !== null || tracking.fetchedAt) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 bg-neutral-50/40 px-5 py-3 text-xs text-neutral-600 sm:px-6">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {tracking.remarks && (
                      <span>
                        <strong className="text-neutral-800">Remarks:</strong> {tracking.remarks}
                      </span>
                    )}
                    {tracking.noOfAttempts !== null && (
                      <span>
                        <strong className="text-neutral-800">Delivery Attempts:</strong>{' '}
                        {tracking.noOfAttempts}
                      </span>
                    )}
                  </div>
                  {tracking.fetchedAt && (
                    <span className="text-[11px] text-neutral-400">
                      Updated {formatTimestamp(tracking.fetchedAt)}
                    </span>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Local Order Summary Card */}
          {order && (
            <section className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-neutral-900">Order Summary</h2>
                    <p className="text-xs text-neutral-500">
                      {[
                        order.orderNumber ? `Order ${order.orderNumber}` : null,
                        formatOrderDate(order.createdAt)
                          ? `Placed ${formatOrderDate(order.createdAt)}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>

                {order.orderStatus && (
                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold capitalize text-neutral-700">
                    {order.orderStatus}
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {order.items.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Items ({order.itemCount})
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${item.title}-${idx}`}
                          className="flex items-center justify-between text-xs text-neutral-700"
                        >
                          <span className="font-medium text-neutral-900">
                            {item.title}
                            {item.variantTitle ? ` — ${item.variantTitle}` : ''}
                          </span>
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-semibold text-neutral-600">
                            ×{item.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2 text-xs text-neutral-600">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Shipping Details
                  </p>
                  {order.trackingNumber && (
                    <p>
                      AWB / Tracking No:{' '}
                      <span className="font-mono font-semibold text-neutral-900">
                        {order.trackingNumber}
                      </span>
                    </p>
                  )}
                  {(order.destinationCity || order.destinationState) && (
                    <p>
                      Destination:{' '}
                      <span className="font-semibold text-neutral-900">
                        {[order.destinationCity, order.destinationState].filter(Boolean).join(', ')}
                      </span>
                    </p>
                  )}
                  <p>
                    Courier:{' '}
                    <span className="font-semibold text-neutral-900">
                      {order.courierProvider === 'other' ? 'Partner Courier' : 'DTDC Express'}
                    </span>
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Scan Timeline */}
          {tracking?.events && tracking.events.length > 0 && (
            <section className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-xs sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-base font-bold text-neutral-900">Shipment Timeline</h2>
                </div>
                <span className="text-xs font-medium text-neutral-500">
                  {tracking.events.length}{' '}
                  {tracking.events.length === 1 ? 'update' : 'updates'}
                </span>
              </div>

              <ol className="relative space-y-5 border-l-2 border-neutral-200 pl-6">
                {tracking.events.map((event, idx) => {
                  const isLatest = idx === 0
                  const isDelivered = event.code.toUpperCase() === 'DLV'
                  return (
                    <li
                      key={`${event.code}-${event.actionDateRaw}-${event.actionTimeRaw}-${idx}`}
                      className="relative"
                    >
                      <span
                        className={`absolute top-1 -left-[31px] flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-white ${
                          isDelivered
                            ? 'bg-emerald-500'
                            : isLatest
                              ? 'bg-indigo-600'
                              : 'bg-neutral-300'
                        }`}
                      />

                      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={`text-sm font-bold ${
                                isLatest ? 'text-neutral-900' : 'text-neutral-700'
                              }`}
                            >
                              {event.action}
                            </p>
                            {isDelivered && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            )}
                            <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-500">
                              {event.code}
                            </span>
                          </div>

                          {(event.origin || event.destination) && (
                            <p className="mt-0.5 text-xs text-neutral-600">
                              {[event.origin, event.destination].filter(Boolean).join(' → ')}
                            </p>
                          )}

                          {event.remarks && (
                            <p className="mt-1 text-xs font-medium text-neutral-700">
                              {event.remarks}
                            </p>
                          )}

                          {event.manifestNo && (
                            <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
                              Manifest: {event.manifestNo}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 text-xs text-neutral-500 sm:text-right">
                          <div className="font-semibold text-neutral-700">
                            {event.actionDateFormatted || '—'}
                          </div>
                          {event.actionTimeFormatted && <div>{event.actionTimeFormatted}</div>}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          )}
        </div>
      )}

      {/* Help / Support Footer */}
      {!hasSearched && !loading && (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Search className="h-4 w-4" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-neutral-900">Use Order ID or AWB</h3>
            <p className="mt-1 text-xs text-neutral-600">
              Track with either your ReviewNest Order Number or DTDC consignment number.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Truck className="h-4 w-4" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-neutral-900">Live Courier Scans</h3>
            <p className="mt-1 text-xs text-neutral-600">
              Real-time pickup, transit, out-for-delivery, and delivery confirmation scans.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-neutral-900">Need Assistance?</h3>
            <p className="mt-1 text-xs text-neutral-600">
              Questions about delivery?{' '}
              <Link href="/contact" className="font-semibold text-indigo-600 hover:underline">
                Contact our team
              </Link>{' '}
              or message us on WhatsApp.
            </p>
          </div>
        </div>
      )}

      {/* Support Strip */}
      <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-5 sm:flex-row">
        <div>
          <h3 className="text-sm font-bold text-neutral-900">Need help with your delivery?</h3>
          <p className="mt-0.5 text-xs text-neutral-600">
            Our team can assist with address updates, delayed scans, or re-delivery requests.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            <WhatsAppIcon className="h-4 w-4 fill-current" />
            <span>WhatsApp Support</span>
          </a>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors"
          >
            <span>Browse Shop</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
