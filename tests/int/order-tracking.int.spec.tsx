import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import {
  formatDtdcDate,
  formatDtdcTime,
  isValidTrackingQuery,
  parseDtdcDateTimeToMs,
  resolveTrackingStage,
  generateOrderNumber,
} from '@/lib/order-tracking'
import {
  DTDC_TRACKING_ENDPOINTS,
  fetchDtdcTracking,
  getDtdcAccessToken,
  getDtdcConfig,
  normalizeDtdcResponse,
  resetDtdcTokenCache,
  type DtdcRawTrackingResponse,
} from '@/lib/dtdc'
import { toPublicOrderSummary, type OrderTrackingDoc } from '@/lib/order-tracking-server'
import { OrderTracker } from '@/components/shop/OrderTracker'

let mockSearchParams = new URLSearchParams()

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}))

const SAMPLE_DTDC_RESPONSE: DtdcRawTrackingResponse = {
  statusCode: 200,
  statusFlag: true,
  status: 'SUCCESS',
  errorDetails: null,
  trackHeader: {
    strShipmentNo: '7D111521048',
    strRefNo: '65290119',
    strCNProduct: 'STANDARD',
    strActualServiceType: 'STANDARD',
    strBookingType: 'DOM',
    strOrigin: 'GHAZIABAD',
    strOriginRemarks: 'Booked By',
    strBookedDate: '27052025',
    strBookedTime: '20:38:43',
    strPieces: '1',
    strWeightUnit: 'KG',
    strWeight: '1.0',
    strDestination: 'DADRI',
    strStatus: 'Delivered',
    strStatusTransOn: '29052025',
    strStatusTransTime: '1143',
    strStatusRelCode: 'FAM',
    strRemarks: 'Pankaj. Davi',
    strNoOfAttempts: '2',
    strExpectedDeliveryDate: '29052025',
    strRevExpectedDeliveryDate: '30052025',
  },
  trackDetails: [
    {
      strCode: 'BKD',
      strAction: 'Booked',
      strManifestNo: '',
      strOrigin: 'GHAZIABAD APEX',
      strActionDate: '27052025',
      strActionTime: '2038',
      sTrRemarks: '',
    },
    {
      strCode: 'NONDLV',
      strAction: 'Not Delivered',
      strManifestNo: '04012116892LI',
      strOrigin: 'GHAZIABAD APEX',
      strActionDate: '28052025',
      strActionTime: '1944',
      sTrRemarks: 'DLK|OFFICE CLOSED OR DOOR LOCK-(CIR)',
    },
    {
      strCode: 'DLV',
      strAction: 'Delivered',
      strManifestNo: '',
      strOrigin: 'GHAZIABAD APEX',
      strActionDate: '29052025',
      strActionTime: '1143',
      sTrRemarks: 'Pankaj. Davi',
    },
  ],
}

describe('Order Tracking (DTDC REST API V4)', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    resetDtdcTokenCache()
    mockSearchParams = new URLSearchParams()
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanup()
    process.env = originalEnv
    vi.unstubAllGlobals()
  })

  describe('Formatting & validation helpers', () => {
    it('formats DTDC DDMMYYYY dates and HHMM / HH:MM:SS times', () => {
      expect(formatDtdcDate('29052025')).toBe('29 May 2025')
      expect(formatDtdcDate('01012026')).toBe('01 Jan 2026')
      expect(formatDtdcDate('')).toBeNull()
      expect(formatDtdcTime('1143')).toBe('11:43 AM')
      expect(formatDtdcTime('20:38:43')).toBe('08:38 PM')
      expect(formatDtdcTime('0005')).toBe('12:05 AM')
      expect(formatDtdcTime('N/A')).toBeNull()
    })

    it('parses DTDC date and time into sortable epoch ms', () => {
      const older = parseDtdcDateTimeToMs('27052025', '2038')
      const newer = parseDtdcDateTimeToMs('29052025', '1143')
      expect(older).not.toBeNull()
      expect(newer).not.toBeNull()
      expect(newer!).toBeGreaterThan(older!)
    })

    it('validates tracking queries safely', () => {
      expect(isValidTrackingQuery('7D111521048')).toBe(true)
      expect(isValidTrackingQuery('RN-261224-ABCD')).toBe(true)
      expect(isValidTrackingQuery('#100001')).toBe(true)
      expect(isValidTrackingQuery('ab')).toBe(false)
      expect(isValidTrackingQuery('<script>alert(1)</script>')).toBe(false)
      expect(isValidTrackingQuery('')).toBe(false)
    })

    it('generates clean order numbers matching RN-YYMMDD-XXXX', () => {
      const num = generateOrderNumber(new Date('2026-12-24T12:00:00Z'))
      expect(num).toMatch(/^RN-261224-[A-Z0-9]{4}$/)
    })

    it('maps DTDC statuses and scan codes to progress stages', () => {
      expect(resolveTrackingStage('Delivered', 'DLV', true)).toBe('delivered')
      expect(resolveTrackingStage('Out For Delivery', 'OUTDLV', true)).toBe('out_for_delivery')
      expect(resolveTrackingStage('Not Delivered', 'NONDLV', true)).toBe('exception')
      expect(resolveTrackingStage('RTO Initiated', 'RTO', true)).toBe('rto')
      expect(resolveTrackingStage('In Transit', 'DISPATCHED', true)).toBe('in_transit')
      expect(resolveTrackingStage('Booked', 'BKD', true)).toBe('booked')
      expect(resolveTrackingStage('', '', false)).toBe('order_placed')
    })
  })

  describe('normalizeDtdcResponse', () => {
    it('normalizes the sample DTDC response and sorts events newest first with sTrRemarks', () => {
      const normalized = normalizeDtdcResponse(SAMPLE_DTDC_RESPONSE, {
        trkType: 'cnno',
        queryValue: '7D111521048',
        fetchedAt: '2026-12-24T10:00:00.000Z',
      })

      expect(normalized.provider).toBe('dtdc')
      expect(normalized.shipmentNo).toBe('7D111521048')
      expect(normalized.refNo).toBe('65290119')
      expect(normalized.stage).toBe('delivered')
      expect(normalized.origin).toBe('GHAZIABAD')
      expect(normalized.destination).toBe('DADRI')
      expect(normalized.bookedDateFormatted).toBe('27 May 2025')
      expect(normalized.bookedTimeFormatted).toBe('08:38 PM')
      expect(normalized.expectedDeliveryDateFormatted).toBe('29 May 2025')
      expect(normalized.revisedExpectedDeliveryDateFormatted).toBe('30 May 2025')
      expect(normalized.noOfAttempts).toBe(2)

      expect(normalized.events).toHaveLength(3)
      expect(normalized.events[0].code).toBe('DLV')
      expect(normalized.events[0].remarks).toBe('Pankaj. Davi')
      expect(normalized.events[1].code).toBe('NONDLV')
      expect(normalized.events[1].remarks).toBe('DLK|OFFICE CLOSED OR DOOR LOCK-(CIR)')
      expect(normalized.events[2].code).toBe('BKD')
    })
  })

  describe('DTDC API client (auth cache, endpoints, retry, errors)', () => {
    it('selects staging vs production endpoints from DTDC_ENV', () => {
      process.env.DTDC_ENV = 'staging'
      expect(getDtdcConfig().authUrl).toBe(DTDC_TRACKING_ENDPOINTS.staging.auth)
      expect(getDtdcConfig().trackUrl).toBe(DTDC_TRACKING_ENDPOINTS.staging.track)

      process.env.DTDC_ENV = 'production'
      expect(getDtdcConfig().authUrl).toBe(DTDC_TRACKING_ENDPOINTS.production.auth)
      expect(getDtdcConfig().trackUrl).toBe(DTDC_TRACKING_ENDPOINTS.production.track)
    })

    it('returns NOT_CONFIGURED cleanly when credentials are missing', async () => {
      delete process.env.DTDC_USERNAME
      delete process.env.DTDC_PASSWORD
      delete process.env.DTDC_ACCESS_TOKEN

      const result = await fetchDtdcTracking('7D111521048')
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.code).toBe('NOT_CONFIGURED')
      }
    })

    it('caches auth token and retries once on HTTP 401', async () => {
      delete process.env.DTDC_ACCESS_TOKEN
      delete process.env.DTDC_AUTH_URL
      delete process.env.DTDC_TRACK_URL
      process.env.DTDC_ENV = 'staging'
      process.env.DTDC_USERNAME = 'test-user'
      process.env.DTDC_PASSWORD = 'test-password'

      const fetchMock = vi
        .fn()
        // First auth
        .mockResolvedValueOnce(new Response('token-1', { status: 200 }))
        // First tracking call -> 401 expired token
        .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }))
        // Refresh auth
        .mockResolvedValueOnce(new Response(JSON.stringify({ token: 'token-2' }), { status: 200 }))
        // Second tracking call -> success
        .mockResolvedValueOnce(
          new Response(JSON.stringify(SAMPLE_DTDC_RESPONSE), { status: 200 }),
        )

      vi.stubGlobal('fetch', fetchMock)

      const result = await fetchDtdcTracking('7D111521048', 'cnno')
      expect(result.ok).toBe(true)
      expect(fetchMock).toHaveBeenCalledTimes(4)

      // Subsequent token lookup should reuse cached token-2
      const cachedToken = await getDtdcAccessToken()
      expect(cachedToken).toBe('token-2')
      expect(fetchMock).toHaveBeenCalledTimes(4)

      // Verify tracking request payload and x-access-token header
      const lastCall = fetchMock.mock.calls[3]
      expect(lastCall[0]).toBe(DTDC_TRACKING_ENDPOINTS.staging.track)
      expect(lastCall[1]?.headers).toMatchObject({
        'Content-Type': 'application/json',
        'x-access-token': 'token-2',
      })
      expect(JSON.parse(String(lastCall[1]?.body))).toEqual({
        trkType: 'cnno',
        strcnno: '7D111521048',
        addtnlDtl: 'Y',
      })
    })

    it('uses DTDC_ACCESS_TOKEN directly and falls back to username/password auth on 401', async () => {
      process.env.DTDC_ENV = 'production'
      process.env.DTDC_ACCESS_TOKEN = 'static-live-token'
      process.env.DTDC_USERNAME = 'GL26319_trk_json'
      process.env.DTDC_PASSWORD = 'secret'

      const fetchMock = vi
        .fn()
        // First tracking call with static token -> 401
        .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }))
        // Fallback auth request using username/password
        .mockResolvedValueOnce(new Response('refreshed-token', { status: 200 }))
        // Retry tracking call with refreshed token -> success
        .mockResolvedValueOnce(
          new Response(JSON.stringify(SAMPLE_DTDC_RESPONSE), { status: 200 }),
        )

      vi.stubGlobal('fetch', fetchMock)

      const result = await fetchDtdcTracking('7D111521048', 'cnno')
      expect(result.ok).toBe(true)
      expect(fetchMock).toHaveBeenCalledTimes(3)
      expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
        'x-access-token': 'static-live-token',
      })
      expect(String(fetchMock.mock.calls[1][0])).toContain(
        DTDC_TRACKING_ENDPOINTS.production.auth,
      )
      expect(fetchMock.mock.calls[2][1]?.headers).toMatchObject({
        'x-access-token': 'refreshed-token',
      })
    })

    it('maps DTDC FAILED / statusFlag false to NOT_FOUND with strError message', async () => {
      process.env.DTDC_ACCESS_TOKEN = 'static-token'
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              statusCode: 200,
              statusFlag: false,
              status: 'FAILED',
              errorDetails: [{ name: 'strError', value: 'NO DATA FOUND FOR THIS CNNO NUMBER' }],
            }),
            { status: 200 },
          ),
        ),
      )

      const result = await fetchDtdcTracking('INVALID123', 'cnno')
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.code).toBe('NOT_FOUND')
        expect(result.message).toBe('NO DATA FOUND FOR THIS CNNO NUMBER')
      }
    })
  })

  describe('toPublicOrderSummary (PII protection)', () => {
    it('excludes customer email, phone, name, and street address from public output', () => {
      const doc = {
        id: 'ord-1',
        orderNumber: 'RN-261224-ABCD',
        trackingNumber: '7D111521048',
        courierProvider: 'dtdc',
        status: 'processing',
        customerEmail: 'secret@example.com',
        shippingAddress: {
          firstName: 'John',
          lastName: 'Doe',
          phone: '+919999999999',
          addressLine1: '42 Private Street',
          city: 'Dadri',
          state: 'Uttar Pradesh',
        },
        items: [{ product: { title: 'NFC Standee Pro' }, quantity: 2 }],
        createdAt: '2026-12-24T08:00:00.000Z',
      } as unknown as OrderTrackingDoc

      const summary = toPublicOrderSummary(doc)
      const serialized = JSON.stringify(summary)

      expect(summary.orderNumber).toBe('RN-261224-ABCD')
      expect(summary.itemCount).toBe(2)
      expect(summary.items[0]).toEqual({ title: 'NFC Standee Pro', quantity: 2 })
      expect(summary.destinationCity).toBe('Dadri')
      expect(summary.destinationState).toBe('Uttar Pradesh')

      expect(serialized).not.toContain('secret@example.com')
      expect(serialized).not.toContain('+919999999999')
      expect(serialized).not.toContain('42 Private Street')
      expect(serialized).not.toContain('John')
      expect(serialized).not.toContain('Doe')
    })
  })

  describe('OrderTracker UI component', () => {
    it('auto-loads tracking results when ?id= is present in the URL', async () => {
      mockSearchParams = new URLSearchParams('id=7D111521048')

      const normalized = normalizeDtdcResponse(SAMPLE_DTDC_RESPONSE, {
        trkType: 'cnno',
        queryValue: '7D111521048',
        fetchedAt: '2026-12-24T10:00:00.000Z',
      })

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              ok: true,
              query: '7D111521048',
              trackingConfigured: true,
              order: {
                orderNumber: 'RN-261224-ABCD',
                referenceNumber: null,
                trackingNumber: '7D111521048',
                courierProvider: 'dtdc',
                trackingUrl: null,
                orderStatus: 'processing',
                trackingStatus: 'Delivered',
                estimatedDelivery: '30 May 2025',
                lastTrackedAt: '2026-12-24T10:00:00.000Z',
                createdAt: '2026-12-20T10:00:00.000Z',
                destinationCity: 'Dadri',
                destinationState: 'Uttar Pradesh',
                itemCount: 1,
                items: [{ title: 'Acrylic NFC Standee', quantity: 1 }],
              },
              tracking: normalized,
            }),
            { status: 200 },
          ),
        ),
      )

      render(<OrderTracker supportWhatsapp="8085589371" />)

      await waitFor(() => {
        expect(screen.getByText('Shipment Timeline')).toBeTruthy()
      })

      expect(screen.getAllByText('Delivered').length).toBeGreaterThan(0)
      expect(screen.getByText('Acrylic NFC Standee')).toBeTruthy()
      expect(screen.getByText('GHAZIABAD → DADRI')).toBeTruthy()
      expect(screen.getByText('DLK|OFFICE CLOSED OR DOOR LOCK-(CIR)')).toBeTruthy()
    })

    it('submits a search query and displays an error state when not found', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              ok: false,
              query: 'UNKNOWN99',
              trackingConfigured: true,
              order: null,
              tracking: null,
              error: 'NO DATA FOUND FOR THIS CNNO NUMBER',
            }),
            { status: 404 },
          ),
        ),
      )

      render(<OrderTracker supportWhatsapp="8085589371" />)

      fireEvent.change(screen.getByLabelText(/Enter Order Number/i), {
        target: { value: 'UNKNOWN99' },
      })
      fireEvent.click(screen.getByRole('button', { name: /Track Order/i }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeTruthy()
      })
      expect(screen.getByText('NO DATA FOUND FOR THIS CNNO NUMBER')).toBeTruthy()
    })
  })
})
