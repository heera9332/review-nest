export type DtdcTrackType = 'cnno' | 'reference'
export type TrackQueryMode = 'auto' | DtdcTrackType

export type TrackingProgressStage =
  | 'order_placed'
  | 'booked'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'exception'
  | 'rto'

export type TrackingStatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

export interface NormalizedTrackingEvent {
  code: string
  action: string
  manifestNo: string | null
  origin: string | null
  destination: string | null
  originCode: string | null
  destinationCode: string | null
  actionDateRaw: string | null
  actionTimeRaw: string | null
  actionDateFormatted: string | null
  actionTimeFormatted: string | null
  timestampMs: number | null
  remarks: string | null
  latitude: string | null
  longitude: string | null
}

export interface NormalizedTrackingData {
  provider: 'dtdc'
  trackedBy: DtdcTrackType
  queryValue: string
  shipmentNo: string | null
  refNo: string | null
  altRefNo: string | null
  serviceType: string | null
  product: string | null
  bookingType: string | null
  mode: string | null
  origin: string | null
  originRemarks: string | null
  destination: string | null
  bookedDateRaw: string | null
  bookedTimeRaw: string | null
  bookedDateFormatted: string | null
  bookedTimeFormatted: string | null
  expectedDeliveryDateRaw: string | null
  expectedDeliveryDateFormatted: string | null
  revisedExpectedDeliveryDateRaw: string | null
  revisedExpectedDeliveryDateFormatted: string | null
  pieces: string | null
  weight: string | null
  weightUnit: string | null
  status: string
  statusDateRaw: string | null
  statusTimeRaw: string | null
  statusDateFormatted: string | null
  statusTimeFormatted: string | null
  statusRelName: string | null
  remarks: string | null
  noOfAttempts: number | null
  rtoNumber: string | null
  stage: TrackingProgressStage
  events: NormalizedTrackingEvent[]
  fetchedAt: string
}

export interface PublicOrderItemSummary {
  title: string
  variantTitle?: string | null
  quantity: number
}

export interface PublicOrderSummary {
  orderNumber: string | null
  referenceNumber: string | null
  trackingNumber: string | null
  courierProvider: 'dtdc' | 'other'
  trackingUrl: string | null
  orderStatus: string | null
  trackingStatus: string | null
  estimatedDelivery: string | null
  lastTrackedAt: string | null
  createdAt: string
  destinationCity: string | null
  destinationState: string | null
  itemCount: number
  items: PublicOrderItemSummary[]
}

export interface OrderTrackingApiResponse {
  ok: boolean
  query: string
  trackingConfigured: boolean
  order: PublicOrderSummary | null
  tracking: NormalizedTrackingData | null
  message?: string
  error?: string
  cached?: boolean
}

const VALID_TRACKING_QUERY_REGEX = /^[A-Za-z0-9#/_.\-\s]{3,64}$/

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

export const TRACKING_PROGRESS_STEPS: Array<{
  id: Exclude<TrackingProgressStage, 'exception' | 'rto'>
  label: string
}> = [
  { id: 'order_placed', label: 'Order Placed' },
  { id: 'booked', label: 'Booked / Picked Up' },
  { id: 'in_transit', label: 'In Transit' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
]

export function sanitizeTrackingQuery(input?: string | null): string {
  if (!input) return ''
  return input.trim().replace(/\s+/g, ' ')
}

export function isValidTrackingQuery(input?: string | null): boolean {
  const cleaned = sanitizeTrackingQuery(input)
  return VALID_TRACKING_QUERY_REGEX.test(cleaned)
}

export function cleanNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.toUpperCase() === 'N/A') return null
  return trimmed
}

/**
 * Formats DTDC DDMMYYYY dates (e.g. "29052025") into "29 May 2025".
 */
export function formatDtdcDate(raw?: string | null): string | null {
  const value = cleanNullableString(raw)
  if (!value) return null

  const compactMatch = /^(\d{2})(\d{2})(\d{4})$/.exec(value)
  if (compactMatch) {
    const day = Number(compactMatch[1])
    const month = Number(compactMatch[2])
    const year = Number(compactMatch[3])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1990 && year <= 2100) {
      return `${String(day).padStart(2, '0')} ${MONTHS_SHORT[month - 1]} ${year}`
    }
  }

  return value
}

/**
 * Formats DTDC HHMM (e.g. "1143") or HH:MM:SS (e.g. "20:38:43") times into 12-hour format.
 */
export function formatDtdcTime(raw?: string | null): string | null {
  const value = cleanNullableString(raw)
  if (!value) return null

  let hours: number | null = null
  let minutes: number | null = null

  const hhmmMatch = /^(\d{2})(\d{2})$/.exec(value)
  if (hhmmMatch) {
    hours = Number(hhmmMatch[1])
    minutes = Number(hhmmMatch[2])
  } else {
    const colonMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value)
    if (colonMatch) {
      hours = Number(colonMatch[1])
      minutes = Number(colonMatch[2])
    }
  }

  if (hours === null || minutes === null || hours > 23 || minutes > 59) {
    return value
  }

  const period = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
}

/**
 * Converts DTDC date (DDMMYYYY) and time (HHMM or HH:MM:SS) to epoch milliseconds (IST +05:30).
 */
export function parseDtdcDateTimeToMs(
  dateRaw?: string | null,
  timeRaw?: string | null,
): number | null {
  const dateVal = cleanNullableString(dateRaw)
  if (!dateVal) return null

  const dateMatch = /^(\d{2})(\d{2})(\d{4})$/.exec(dateVal)
  if (!dateMatch) return null

  const day = dateMatch[1]
  const month = dateMatch[2]
  const year = dateMatch[3]

  let hour = '00'
  let minute = '00'
  let second = '00'

  const timeVal = cleanNullableString(timeRaw)
  if (timeVal) {
    const hhmmMatch = /^(\d{2})(\d{2})$/.exec(timeVal)
    const colonMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(timeVal)
    if (hhmmMatch) {
      hour = hhmmMatch[1]
      minute = hhmmMatch[2]
    } else if (colonMatch) {
      hour = colonMatch[1].padStart(2, '0')
      minute = colonMatch[2]
      second = colonMatch[3] || '00'
    }
  }

  const parsed = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}+05:30`)
  return Number.isNaN(parsed) ? null : parsed
}

/**
 * Maps DTDC header status and latest scan code to a normalized progress stage.
 */
export function resolveTrackingStage(
  status?: string | null,
  latestCode?: string | null,
  hasEvents = false,
): TrackingProgressStage {
  const s = (status || '').trim().toUpperCase()
  const code = (latestCode || '').trim().toUpperCase()

  if (code === 'DLV' || s === 'DELIVERED' || (s.includes('DELIVERED') && !s.includes('NOT'))) {
    return 'delivered'
  }

  if (code === 'RTO' || s.includes('RTO') || s.includes('RETURNED')) {
    return 'rto'
  }

  if (
    code === 'NONDLV' ||
    code === 'HELDUP' ||
    code === 'PCNO' ||
    s.includes('NOT DELIVERED') ||
    s.includes('HELDUP') ||
    s.includes('HELD UP') ||
    s.includes('ATTEMPTED') ||
    s.includes('UNDELIVERED')
  ) {
    return 'exception'
  }

  if (code === 'OUTDLV' || s.includes('OUT FOR DELIVERY')) {
    return 'out_for_delivery'
  }

  if (
    s.includes('IN TRANSIT') ||
    s.includes('DISPATCHED') ||
    s.includes('RECEIVED') ||
    s.includes('DELIVERY PROCESS') ||
    s.includes('CUSTOMS') ||
    s.includes('AIRPORT') ||
    code === 'INTRANS' ||
    code === 'DISPATCHED' ||
    code === 'RECEIVED'
  ) {
    return 'in_transit'
  }

  if (
    code === 'BKD' ||
    code === 'PCUP' ||
    code === 'PCAW' ||
    code === 'PCSC' ||
    code === 'PCRA' ||
    s.includes('BOOKED') ||
    s.includes('PICKED') ||
    s.includes('PICKUP') ||
    hasEvents
  ) {
    return 'booked'
  }

  return 'order_placed'
}

export function getStatusTone(
  status?: string | null,
  stage?: TrackingProgressStage,
): TrackingStatusTone {
  const resolved = stage ?? resolveTrackingStage(status)
  switch (resolved) {
    case 'delivered':
      return 'success'
    case 'out_for_delivery':
    case 'in_transit':
    case 'booked':
      return 'info'
    case 'exception':
      return 'warning'
    case 'rto':
      return 'danger'
    default:
      return 'neutral'
  }
}

export function getProgressStepIndex(stage: TrackingProgressStage): number {
  switch (stage) {
    case 'order_placed':
      return 0
    case 'booked':
      return 1
    case 'in_transit':
      return 2
    case 'out_for_delivery':
      return 3
    case 'delivered':
      return 4
    case 'exception':
    case 'rto':
      return 3
    default:
      return 0
  }
}

export function buildTrackOrderPath(query: string): string {
  return `/track-order?id=${encodeURIComponent(sanitizeTrackingQuery(query))}`
}

export function generateOrderNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `RN-${yy}${mm}${dd}-${random}`
}
