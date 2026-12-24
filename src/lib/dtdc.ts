import {
  cleanNullableString,
  formatDtdcDate,
  formatDtdcTime,
  parseDtdcDateTimeToMs,
  resolveTrackingStage,
  type DtdcTrackType,
  type NormalizedTrackingData,
  type NormalizedTrackingEvent,
} from './order-tracking'

export const DTDC_TRACKING_ENDPOINTS = {
  staging: {
    auth: 'https://dtdcstagingapi.dtdc.com/dtdc-api/api/dtdc/authenticate',
    track: 'https://dtdcstagingapi.dtdc.com/dtdc-tracking-api/dtdc-api/rest/JSONCnTrk/getTrackDetails',
  },
  production: {
    auth: 'https://blktracksvc.dtdc.com/dtdc-api/api/dtdc/authenticate',
    track: 'https://blktracksvc.dtdc.com/dtdc-api/rest/JSONCnTrk/getTrackDetails',
  },
} as const

export type DtdcEnvironment = keyof typeof DTDC_TRACKING_ENDPOINTS

const DEFAULT_TIMEOUT_MS = 12_000
const DEFAULT_TOKEN_TTL_MS = 23 * 60 * 60 * 1000 // 23 hours

interface DtdcConfig {
  env: DtdcEnvironment
  authUrl: string
  trackUrl: string
  username: string | null
  password: string | null
  staticToken: string | null
  tokenTtlMs: number
}

interface TokenCacheEntry {
  key: string
  token: string
  expiresAt: number
}

interface DtdcRawErrorDetail {
  name?: string
  value?: string
}

interface DtdcRawTrackHeader {
  strShipmentNo?: string
  strRefNo?: string
  strAltReferenceNumber?: string
  strCNType?: string
  strCNTypeCode?: string
  strCNTypeName?: string
  strCNProduct?: string
  strActualServiceType?: string
  strBookingType?: string
  strModeCode?: string
  strMode?: string
  strOrigin?: string
  strOriginRemarks?: string
  strBookedDate?: string
  strBookedOn?: string
  strBookedTime?: string
  strPieces?: string
  strWeightUnit?: string
  strWeight?: string
  strDestination?: string
  strStatus?: string
  strStatusTransOn?: string
  strStatusTransTime?: string
  strStatusRelCode?: string
  strStatusRelName?: string
  strRemarks?: string
  strNoOfAttempts?: string | number
  strRtoNumber?: string
  strExpectedDeliveryDate?: string
  strRevExpectedDeliveryDate?: string
}

interface DtdcRawTrackDetail {
  strCode?: string
  strAction?: string
  strManifestNo?: string
  strOrigin?: string
  strDestination?: string
  strOriginCode?: string
  strDestinationCode?: string
  strActionDate?: string
  strActionTime?: string
  strRemarks?: string
  /** DTDC sample JSON payload uses capital T in `sTrRemarks`. */
  sTrRemarks?: string
  strLatitude?: string
  strLongitude?: string
}

export interface DtdcRawTrackingResponse {
  statusCode?: number
  statusFlag?: boolean
  status?: string
  errorDetails?: DtdcRawErrorDetail[] | null
  trackHeader?: DtdcRawTrackHeader | null
  trackDetails?: DtdcRawTrackDetail[] | null
}

export type DtdcFetchResult =
  | {
      ok: true
      data: NormalizedTrackingData
    }
  | {
      ok: false
      code: 'NOT_CONFIGURED' | 'NOT_FOUND' | 'AUTH_ERROR' | 'UPSTREAM_ERROR' | 'INVALID_INPUT'
      message: string
      statusCode?: number
    }

let tokenCache: TokenCacheEntry | null = null
let inFlightTokenRequest: { key: string; promise: Promise<string> } | null = null

export function resetDtdcTokenCache(): void {
  tokenCache = null
  inFlightTokenRequest = null
}

export function getDtdcConfig(): DtdcConfig {
  const rawEnv = (process.env.DTDC_ENV || '').trim().toLowerCase()
  const env: DtdcEnvironment = rawEnv === 'staging' ? 'staging' : 'production'
  const defaults = DTDC_TRACKING_ENDPOINTS[env]

  const ttlRaw = Number(process.env.DTDC_TOKEN_TTL_MS)
  const tokenTtlMs = Number.isFinite(ttlRaw) && ttlRaw > 0 ? ttlRaw : DEFAULT_TOKEN_TTL_MS

  return {
    env,
    authUrl: (process.env.DTDC_AUTH_URL || '').trim() || defaults.auth,
    trackUrl: (process.env.DTDC_TRACK_URL || '').trim() || defaults.track,
    username: (process.env.DTDC_USERNAME || '').trim() || null,
    password: (process.env.DTDC_PASSWORD || '').trim() || null,
    staticToken: (process.env.DTDC_ACCESS_TOKEN || '').trim() || null,
    tokenTtlMs,
  }
}

export function isDtdcConfigured(): boolean {
  const cfg = getDtdcConfig()
  return Boolean(cfg.staticToken || (cfg.username && cfg.password))
}

function extractTokenFromResponse(rawBody: string): string | null {
  const trimmed = rawBody.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('{') || trimmed.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(trimmed)
      if (typeof parsed === 'string') {
        return parsed.trim() || null
      }
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>
        for (const key of ['token', 'accessToken', 'access_token', 'x-access-token', 'data']) {
          const val = record[key]
          if (typeof val === 'string' && val.trim()) {
            return val.trim()
          }
        }
      }
    } catch {
      // Fall through to plain-text handling
    }
  }

  return trimmed
}

export async function getDtdcAccessToken(options?: {
  forceRefresh?: boolean
  ignoreStaticToken?: boolean
}): Promise<string> {
  const cfg = getDtdcConfig()
  const forceRefresh = Boolean(options?.forceRefresh)
  const ignoreStaticToken = Boolean(options?.ignoreStaticToken)

  if (!forceRefresh && !ignoreStaticToken && cfg.staticToken) {
    return cfg.staticToken
  }

  if (!cfg.username || !cfg.password) {
    if (cfg.staticToken && !ignoreStaticToken) return cfg.staticToken
    throw new Error('DTDC credentials are not configured (set DTDC_USERNAME & DTDC_PASSWORD or DTDC_ACCESS_TOKEN).')
  }

  const cacheKey = `${cfg.env}|${cfg.authUrl}|${cfg.username}`

  if (!forceRefresh && tokenCache && tokenCache.key === cacheKey && tokenCache.expiresAt > Date.now()) {
    return tokenCache.token
  }

  if (!forceRefresh && inFlightTokenRequest && inFlightTokenRequest.key === cacheKey) {
    return inFlightTokenRequest.promise
  }

  const promise = (async () => {
    const authEndpoint = new URL(cfg.authUrl)
    authEndpoint.searchParams.set('username', cfg.username as string)
    authEndpoint.searchParams.set('password', cfg.password as string)

    const response = await fetch(authEndpoint.toString(), {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    })

    const bodyText = await response.text()

    if (response.status !== 200) {
      throw new Error(`DTDC auth failed with HTTP ${response.status}: ${bodyText.slice(0, 180)}`)
    }

    const token = extractTokenFromResponse(bodyText)
    if (!token) {
      throw new Error('DTDC auth returned an empty access token.')
    }

    tokenCache = {
      key: cacheKey,
      token,
      expiresAt: Date.now() + cfg.tokenTtlMs,
    }

    return token
  })()

  inFlightTokenRequest = { key: cacheKey, promise }

  try {
    return await promise
  } finally {
    if (inFlightTokenRequest?.promise === promise) {
      inFlightTokenRequest = null
    }
  }
}

export function normalizeDtdcResponse(
  raw: DtdcRawTrackingResponse,
  params: { trkType: DtdcTrackType; queryValue: string; fetchedAt?: string },
): NormalizedTrackingData {
  const header = raw.trackHeader || {}
  const details = Array.isArray(raw.trackDetails) ? raw.trackDetails : []

  const events: NormalizedTrackingEvent[] = details
    .map((item) => {
      const actionDateRaw = cleanNullableString(item.strActionDate)
      const actionTimeRaw = cleanNullableString(item.strActionTime)
      return {
        code: cleanNullableString(item.strCode) || 'UPDATE',
        action: cleanNullableString(item.strAction) || 'Status Update',
        manifestNo: cleanNullableString(item.strManifestNo),
        origin: cleanNullableString(item.strOrigin),
        destination: cleanNullableString(item.strDestination),
        originCode: cleanNullableString(item.strOriginCode),
        destinationCode: cleanNullableString(item.strDestinationCode),
        actionDateRaw,
        actionTimeRaw,
        actionDateFormatted: formatDtdcDate(actionDateRaw),
        actionTimeFormatted: formatDtdcTime(actionTimeRaw),
        timestampMs: parseDtdcDateTimeToMs(actionDateRaw, actionTimeRaw),
        remarks: cleanNullableString(item.strRemarks ?? item.sTrRemarks),
        latitude: cleanNullableString(item.strLatitude),
        longitude: cleanNullableString(item.strLongitude),
      }
    })
    .map((event, index) => ({ event, index }))
    .sort((a, b) => {
      if (a.event.timestampMs !== null && b.event.timestampMs !== null) {
        if (b.event.timestampMs !== a.event.timestampMs) {
          return b.event.timestampMs - a.event.timestampMs
        }
      } else if (a.event.timestampMs !== null) {
        return -1
      } else if (b.event.timestampMs !== null) {
        return 1
      }
      // Preserve reverse order of equal-timestamp scans (later entries in DTDC response are newer)
      return b.index - a.index
    })
    .map((entry) => entry.event)

  const latestEvent = events[0]
  const bookedDateRaw = cleanNullableString(header.strBookedDate ?? header.strBookedOn)
  const bookedTimeRaw = cleanNullableString(header.strBookedTime)
  const statusDateRaw = cleanNullableString(header.strStatusTransOn) ?? latestEvent?.actionDateRaw ?? null
  const statusTimeRaw = cleanNullableString(header.strStatusTransTime) ?? latestEvent?.actionTimeRaw ?? null
  const expectedDeliveryDateRaw = cleanNullableString(header.strExpectedDeliveryDate)
  const revisedExpectedDeliveryDateRaw = cleanNullableString(header.strRevExpectedDeliveryDate)
  const rawStatus = cleanNullableString(header.strStatus) || latestEvent?.action || 'In Progress'

  const attemptsNum = Number(header.strNoOfAttempts)
  const noOfAttempts = Number.isFinite(attemptsNum) && attemptsNum >= 0 ? attemptsNum : null

  return {
    provider: 'dtdc',
    trackedBy: params.trkType,
    queryValue: params.queryValue,
    shipmentNo: cleanNullableString(header.strShipmentNo),
    refNo: cleanNullableString(header.strRefNo),
    altRefNo: cleanNullableString(header.strAltReferenceNumber),
    serviceType: cleanNullableString(header.strActualServiceType),
    product: cleanNullableString(header.strCNProduct),
    bookingType: cleanNullableString(header.strBookingType),
    mode: cleanNullableString(header.strMode),
    origin: cleanNullableString(header.strOrigin),
    originRemarks: cleanNullableString(header.strOriginRemarks),
    destination: cleanNullableString(header.strDestination),
    bookedDateRaw,
    bookedTimeRaw,
    bookedDateFormatted: formatDtdcDate(bookedDateRaw),
    bookedTimeFormatted: formatDtdcTime(bookedTimeRaw),
    expectedDeliveryDateRaw,
    expectedDeliveryDateFormatted: formatDtdcDate(expectedDeliveryDateRaw),
    revisedExpectedDeliveryDateRaw,
    revisedExpectedDeliveryDateFormatted: formatDtdcDate(revisedExpectedDeliveryDateRaw),
    pieces: cleanNullableString(header.strPieces),
    weight: cleanNullableString(header.strWeight),
    weightUnit: cleanNullableString(header.strWeightUnit),
    status: rawStatus,
    statusDateRaw,
    statusTimeRaw,
    statusDateFormatted: formatDtdcDate(statusDateRaw),
    statusTimeFormatted: formatDtdcTime(statusTimeRaw),
    statusRelName: cleanNullableString(header.strStatusRelName),
    remarks: cleanNullableString(header.strRemarks),
    noOfAttempts,
    rtoNumber: cleanNullableString(header.strRtoNumber),
    stage: resolveTrackingStage(rawStatus, latestEvent?.code, events.length > 0),
    events,
    fetchedAt: params.fetchedAt || new Date().toISOString(),
  }
}

function extractDtdcErrorMessage(raw: DtdcRawTrackingResponse): string {
  if (Array.isArray(raw.errorDetails)) {
    const errItem = raw.errorDetails.find((e) => e.name === 'strError' && e.value)
    if (errItem?.value) return errItem.value.trim()
    const anyVal = raw.errorDetails.find((e) => e.value)?.value
    if (anyVal) return anyVal.trim()
  }
  return 'No tracking details found for this consignment or reference number.'
}

async function performTrackingRequest(
  cfg: DtdcConfig,
  token: string,
  trkType: DtdcTrackType,
  queryValue: string,
): Promise<Response> {
  return fetch(cfg.trackUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-access-token': token,
    },
    body: JSON.stringify({
      trkType,
      strcnno: queryValue,
      addtnlDtl: 'Y',
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
  })
}

/**
 * Fetches live shipment tracking details from DTDC REST Tracking API V4.
 * Automatically caches the auth token and retries once on HTTP 401/403 when username/password are set.
 */
export async function fetchDtdcTracking(
  queryValue: string,
  trkType: DtdcTrackType = 'cnno',
): Promise<DtdcFetchResult> {
  const cleaned = queryValue.trim()
  if (!cleaned) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Please provide a valid consignment or reference number.',
    }
  }

  const cfg = getDtdcConfig()
  if (!isDtdcConfigured()) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message:
        'Live DTDC tracking is not configured yet. Please set DTDC_USERNAME and DTDC_PASSWORD (or DTDC_ACCESS_TOKEN) in the server environment.',
    }
  }

  let token: string
  try {
    token = await getDtdcAccessToken()
  } catch (err) {
    return {
      ok: false,
      code: 'AUTH_ERROR',
      message: err instanceof Error ? err.message : 'Unable to authenticate with DTDC Tracking API.',
    }
  }

  try {
    let response = await performTrackingRequest(cfg, token, trkType, cleaned)

    if ((response.status === 401 || response.status === 403) && cfg.username && cfg.password) {
      resetDtdcTokenCache()
      try {
        token = await getDtdcAccessToken({ forceRefresh: true, ignoreStaticToken: true })
        response = await performTrackingRequest(cfg, token, trkType, cleaned)
      } catch (retryAuthErr) {
        return {
          ok: false,
          code: 'AUTH_ERROR',
          message:
            retryAuthErr instanceof Error
              ? retryAuthErr.message
              : 'DTDC authentication expired and could not be refreshed.',
          statusCode: response.status,
        }
      }
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        code: 'AUTH_ERROR',
        message: 'DTDC rejected the tracking access token.',
        statusCode: response.status,
      }
    }

    if (!response.ok) {
      return {
        ok: false,
        code: 'UPSTREAM_ERROR',
        message: `DTDC Tracking API returned HTTP ${response.status}.`,
        statusCode: response.status,
      }
    }

    const raw = (await response.json()) as DtdcRawTrackingResponse

    const isFailed =
      raw.statusFlag === false ||
      (typeof raw.status === 'string' && raw.status.toUpperCase() === 'FAILED') ||
      !raw.trackHeader

    if (isFailed) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: extractDtdcErrorMessage(raw),
        statusCode: raw.statusCode,
      }
    }

    return {
      ok: true,
      data: normalizeDtdcResponse(raw, { trkType, queryValue: cleaned }),
    }
  } catch (err) {
    return {
      ok: false,
      code: 'UPSTREAM_ERROR',
      message:
        err instanceof Error
          ? err.message
          : 'Unable to reach DTDC Tracking API. Please try again shortly.',
    }
  }
}
