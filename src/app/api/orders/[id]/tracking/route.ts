import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isStaffUser } from '@/lib/roles'
import { syncTrackingForOrderDoc, type OrderTrackingDoc } from '@/lib/order-tracking-server'

export const dynamic = 'force-dynamic'

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    const { user } = await payload.auth({ headers: req.headers })
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 })
    }
    if (!isStaffUser(user)) {
      return NextResponse.json({ ok: false, error: 'Forbidden. Staff access required.' }, { status: 403 })
    }

    const { id } = await context.params
    if (!id) {
      return NextResponse.json({ ok: false, error: 'Missing order ID.' }, { status: 400 })
    }

    let orderDoc: OrderTrackingDoc | null = null
    try {
      orderDoc = (await payload.findByID({
        collection: 'orders',
        id,
        depth: 1,
        overrideAccess: true,
      })) as unknown as OrderTrackingDoc
    } catch {
      orderDoc = null
    }

    if (!orderDoc) {
      return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })
    }

    const result = await syncTrackingForOrderDoc(payload, orderDoc)

    return NextResponse.json(
      {
        ok: result.ok,
        trackingConfigured: result.trackingConfigured,
        tracking: result.tracking,
        message: result.message,
        ...(result.ok ? {} : { error: result.message }),
      },
      {
        status: result.ok
          ? 200
          : result.code === 'NOT_CONFIGURED'
            ? 503
            : result.code === 'NOT_FOUND'
              ? 404
              : result.code === 'AUTH_ERROR'
                ? 502
                : 400,
      },
    )
  } catch (err) {
    console.error('[POST /api/orders/[id]/tracking] Error:', err)
    return NextResponse.json(
      { ok: false, error: 'Failed to sync order tracking from DTDC.' },
      { status: 500 },
    )
  }
}
