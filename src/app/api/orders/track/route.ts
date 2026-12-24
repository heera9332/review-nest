import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  isValidTrackingQuery,
  sanitizeTrackingQuery,
  type TrackQueryMode,
} from '@/lib/order-tracking'
import { lookupOrderTracking } from '@/lib/order-tracking-server'

export const dynamic = 'force-dynamic'

function parseTrackMode(raw?: string | null): TrackQueryMode {
  const normalized = (raw || '').trim().toLowerCase()
  if (normalized === 'cnno' || normalized === 'reference') return normalized
  return 'auto'
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url)
    const rawQuery = url.searchParams.get('query') || url.searchParams.get('id') || ''
    const query = sanitizeTrackingQuery(rawQuery)
    const mode = parseTrackMode(url.searchParams.get('type'))

    if (!query) {
      return NextResponse.json(
        {
          ok: false,
          query: '',
          trackingConfigured: false,
          order: null,
          tracking: null,
          error: 'Please enter your Order Number or DTDC Tracking / AWB Number.',
        },
        { status: 400 },
      )
    }

    if (!isValidTrackingQuery(query)) {
      return NextResponse.json(
        {
          ok: false,
          query,
          trackingConfigured: false,
          order: null,
          tracking: null,
          error: 'Please enter a valid Order Number or AWB Number (3–64 alphanumeric characters).',
        },
        { status: 400 },
      )
    }

    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    const result = await lookupOrderTracking(payload, query, mode)

    return NextResponse.json(result, {
      status: result.ok ? 200 : 404,
      headers: {
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[GET /api/orders/track] Error:', err)
    return NextResponse.json(
      {
        ok: false,
        query: '',
        trackingConfigured: false,
        order: null,
        tracking: null,
        error: 'Unable to check tracking details right now. Please try again shortly.',
      },
      { status: 500 },
    )
  }
}
