import type { Payload, Where } from 'payload'
import { fetchDtdcTracking, isDtdcConfigured, type DtdcFetchResult } from './dtdc'
import {
  sanitizeTrackingQuery,
  type NormalizedTrackingData,
  type OrderTrackingApiResponse,
  type PublicOrderItemSummary,
  type PublicOrderSummary,
  type TrackQueryMode,
} from './order-tracking'

const SYNC_STALE_MS = 15 * 60 * 1000 // 15 minutes

interface OrderItemRecord {
  product?: string | { title?: string | null } | null
  variant?: string | { title?: string | null } | null
  quantity?: number | null
}

export interface OrderTrackingDoc {
  id: string
  orderNumber?: string | null
  referenceNumber?: string | null
  trackingNumber?: string | null
  courierProvider?: string | null
  trackingUrl?: string | null
  trackingStatus?: string | null
  estimatedDelivery?: string | null
  lastTrackedAt?: string | null
  trackingSnapshot?: unknown
  status?: string | null
  createdAt: string
  shippingAddress?: {
    city?: string | null
    state?: string | null
  } | null
  items?: OrderItemRecord[] | null
}

/**
 * Projects a Payload order document into a strictly PII-free public summary.
 * Never includes customer email, phone, name, street address, or transactions.
 */
export function toPublicOrderSummary(order: OrderTrackingDoc): PublicOrderSummary {
  const rawItems = Array.isArray(order.items) ? order.items : []
  const items: PublicOrderItemSummary[] = rawItems.map((item) => {
    const productTitle =
      item.product && typeof item.product === 'object' && typeof item.product.title === 'string'
        ? item.product.title
        : 'ReviewNest Hardware Item'
    const variantTitle =
      item.variant && typeof item.variant === 'object' && typeof item.variant.title === 'string'
        ? item.variant.title
        : null
    const quantity = typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1

    return {
      title: productTitle,
      ...(variantTitle ? { variantTitle } : {}),
      quantity,
    }
  })

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return {
    orderNumber: order.orderNumber || null,
    referenceNumber: order.referenceNumber || null,
    trackingNumber: order.trackingNumber || null,
    courierProvider: order.courierProvider === 'other' ? 'other' : 'dtdc',
    trackingUrl: order.trackingUrl || null,
    orderStatus: order.status || null,
    trackingStatus: order.trackingStatus || null,
    estimatedDelivery: order.estimatedDelivery || null,
    lastTrackedAt: order.lastTrackedAt || null,
    createdAt: order.createdAt,
    destinationCity: order.shippingAddress?.city?.trim() || null,
    destinationState: order.shippingAddress?.state?.trim() || null,
    itemCount,
    items,
  }
}

export function extractCachedSnapshot(raw: unknown): NormalizedTrackingData | null {
  if (!raw || typeof raw !== 'object') return null
  const candidate = raw as Partial<NormalizedTrackingData>
  if (candidate.provider !== 'dtdc' || typeof candidate.status !== 'string') return null
  if (!Array.isArray(candidate.events)) return null
  return candidate as NormalizedTrackingData
}

export async function findOrderForTracking(
  payload: Payload,
  query: string,
): Promise<OrderTrackingDoc | null> {
  const cleaned = sanitizeTrackingQuery(query)
  if (!cleaned) return null

  const variants = Array.from(new Set([cleaned, cleaned.toUpperCase()]))
  const orConditions: Where[] = variants.flatMap((value): Where[] => [
    { orderNumber: { equals: value } },
    { trackingNumber: { equals: value } },
    { referenceNumber: { equals: value } },
  ])

  const res = await payload.find({
    collection: 'orders',
    where: { or: orConditions },
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })

  return (res.docs[0] as unknown as OrderTrackingDoc | undefined) ?? null
}

function shouldSyncOrder(order: OrderTrackingDoc, tracking: NormalizedTrackingData): boolean {
  const nextExpected =
    tracking.revisedExpectedDeliveryDateFormatted || tracking.expectedDeliveryDateFormatted || null

  if (order.trackingStatus !== tracking.status) return true
  if (nextExpected && order.estimatedDelivery !== nextExpected) return true
  if (!order.lastTrackedAt) return true

  const lastMs = Date.parse(order.lastTrackedAt)
  if (Number.isNaN(lastMs)) return true
  return Date.now() - lastMs > SYNC_STALE_MS
}

export async function syncOrderTrackingSnapshot(
  payload: Payload,
  orderId: string,
  tracking: NormalizedTrackingData,
): Promise<void> {
  const estimatedDelivery =
    tracking.revisedExpectedDeliveryDateFormatted || tracking.expectedDeliveryDateFormatted || null

  await payload.update({
    collection: 'orders',
    id: orderId,
    data: {
      trackingStatus: tracking.status,
      estimatedDelivery,
      lastTrackedAt: tracking.fetchedAt,
      trackingSnapshot: tracking as unknown as Record<string, unknown>,
    },
    context: { disableRevalidate: true },
    overrideAccess: true,
  })
}

async function fetchTrackingWithAutoFallback(
  queryValue: string,
  mode: TrackQueryMode,
): Promise<DtdcFetchResult> {
  if (mode === 'cnno') {
    return fetchDtdcTracking(queryValue, 'cnno')
  }
  if (mode === 'reference') {
    return fetchDtdcTracking(queryValue, 'reference')
  }

  const cnnoResult = await fetchDtdcTracking(queryValue, 'cnno')
  if (cnnoResult.ok || cnnoResult.code !== 'NOT_FOUND') {
    return cnnoResult
  }

  const refResult = await fetchDtdcTracking(queryValue, 'reference')
  return refResult.ok ? refResult : cnnoResult
}

/**
 * Resolves live DTDC tracking for a specific order document (used by admin sync endpoint).
 */
export async function syncTrackingForOrderDoc(
  payload: Payload,
  order: OrderTrackingDoc,
): Promise<{
  ok: boolean
  trackingConfigured: boolean
  order: OrderTrackingDoc
  tracking: NormalizedTrackingData | null
  message?: string
  code?: DtdcFetchResult extends { code: infer C } ? C : string
}> {
  const trackingConfigured = isDtdcConfigured()

  if (order.courierProvider === 'other') {
    return {
      ok: false,
      trackingConfigured,
      order,
      tracking: null,
      message: 'This order is set to a non-DTDC courier provider.',
    }
  }

  const awb = order.trackingNumber?.trim() || ''
  const ref = order.referenceNumber?.trim() || order.orderNumber?.trim() || ''

  if (!awb && !ref) {
    return {
      ok: false,
      trackingConfigured,
      order,
      tracking: null,
      message: 'Add a DTDC tracking/AWB number or reference number before syncing.',
    }
  }

  let result: DtdcFetchResult
  if (awb) {
    result = await fetchDtdcTracking(awb, 'cnno')
    if (!result.ok && result.code === 'NOT_FOUND' && ref && ref !== awb) {
      result = await fetchDtdcTracking(ref, 'reference')
    }
  } else {
    result = await fetchDtdcTracking(ref, 'reference')
  }

  if (!result.ok) {
    return {
      ok: false,
      trackingConfigured,
      order,
      tracking: extractCachedSnapshot(order.trackingSnapshot),
      message: result.message,
      code: result.code,
    }
  }

  await syncOrderTrackingSnapshot(payload, order.id, result.data)

  const updatedOrder: OrderTrackingDoc = {
    ...order,
    trackingStatus: result.data.status,
    estimatedDelivery:
      result.data.revisedExpectedDeliveryDateFormatted ||
      result.data.expectedDeliveryDateFormatted ||
      order.estimatedDelivery ||
      null,
    lastTrackedAt: result.data.fetchedAt,
    trackingSnapshot: result.data,
  }

  return {
    ok: true,
    trackingConfigured,
    order: updatedOrder,
    tracking: result.data,
  }
}

/**
 * Resolves public tracking info by Order Number, DTDC AWB / Consignment Number, or Reference Number.
 */
export async function lookupOrderTracking(
  payload: Payload,
  rawQuery: string,
  mode: TrackQueryMode = 'auto',
): Promise<OrderTrackingApiResponse> {
  const query = sanitizeTrackingQuery(rawQuery)
  const trackingConfigured = isDtdcConfigured()

  const order = await findOrderForTracking(payload, query)
  const orderSummary = order ? toPublicOrderSummary(order) : null

  // If the order uses a non-DTDC courier, return the order summary and external link only.
  if (order && order.courierProvider === 'other') {
    return {
      ok: true,
      query,
      trackingConfigured,
      order: orderSummary,
      tracking: null,
      message: order.trackingUrl
        ? 'This order is shipped via another courier. Use the external tracking link below.'
        : 'This order is fulfilled through a custom courier. Contact support if you need a status update.',
    }
  }

  // Decide which value & type to query against DTDC
  let result: DtdcFetchResult
  if (order) {
    const awb = order.trackingNumber?.trim() || ''
    const ref = order.referenceNumber?.trim() || order.orderNumber?.trim() || ''

    if (!awb && !ref) {
      return {
        ok: true,
        query,
        trackingConfigured,
        order: orderSummary,
        tracking: null,
        message: 'Your order has been received and is awaiting shipment dispatch details.',
      }
    }

    if (mode === 'cnno' && awb) {
      result = await fetchDtdcTracking(awb, 'cnno')
    } else if (mode === 'reference' && ref) {
      result = await fetchDtdcTracking(ref, 'reference')
    } else if (awb) {
      result = await fetchDtdcTracking(awb, 'cnno')
      if (!result.ok && result.code === 'NOT_FOUND' && ref && ref !== awb) {
        const fallbackRef = await fetchDtdcTracking(ref, 'reference')
        if (fallbackRef.ok) result = fallbackRef
      }
    } else {
      result = await fetchDtdcTracking(ref, 'reference')
    }
  } else {
    result = await fetchTrackingWithAutoFallback(query, mode)
  }

  if (result.ok) {
    if (order && shouldSyncOrder(order, result.data)) {
      try {
        await syncOrderTrackingSnapshot(payload, order.id, result.data)
      } catch (err) {
        console.error('[lookupOrderTracking] Failed to persist tracking snapshot:', err)
      }
    }

    return {
      ok: true,
      query,
      trackingConfigured,
      order: order
        ? {
            ...orderSummary!,
            trackingStatus: result.data.status,
            estimatedDelivery:
              result.data.revisedExpectedDeliveryDateFormatted ||
              result.data.expectedDeliveryDateFormatted ||
              orderSummary?.estimatedDelivery ||
              null,
            lastTrackedAt: result.data.fetchedAt,
          }
        : null,
      tracking: result.data,
    }
  }

  // Fallback to cached snapshot on upstream outage if the order exists in DB
  if (order && result.code === 'UPSTREAM_ERROR') {
    const cached = extractCachedSnapshot(order.trackingSnapshot)
    if (cached) {
      return {
        ok: true,
        query,
        trackingConfigured,
        order: orderSummary,
        tracking: cached,
        cached: true,
        message: 'Showing the last synced courier update while live tracking is temporarily unavailable.',
      }
    }
  }

  // If the order exists locally, still return the order summary cleanly with an informative message
  if (order) {
    const message =
      result.code === 'NOT_CONFIGURED'
        ? 'Your order is confirmed. Live courier tracking is currently being set up.'
        : result.code === 'NOT_FOUND'
          ? order.trackingNumber
            ? 'Your order is booked, and tracking updates will appear here once DTDC scans the parcel.'
            : 'Your order is confirmed and awaiting dispatch. A tracking number will appear once shipped.'
          : result.message

    return {
      ok: true,
      query,
      trackingConfigured,
      order: orderSummary,
      tracking: null,
      message,
    }
  }

  return {
    ok: false,
    query,
    trackingConfigured,
    order: null,
    tracking: null,
    error: result.message,
  }
}
