import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { businessId, slug, event, rating, source, locale } = body

    if (!businessId && !slug) {
      return NextResponse.json({ error: 'Missing businessId or slug' }, { status: 400 })
    }

    if (
      !event ||
      !['view', 'google_click', 'qr_scan', 'rating', 'internal_feedback'].includes(event)
    ) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 })
    }

    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    // Find business by id or slug
    let business: any = null
    if (businessId) {
      try {
        business = await payload.findByID({
          collection: 'businesses',
          id: businessId,
          overrideAccess: true,
        })
      } catch {
        // fallback
      }
    }

    if (!business && slug) {
      const res = await payload.find({
        collection: 'businesses',
        where: { slug: { equals: slug } },
        limit: 1,
        overrideAccess: true,
      })
      business = res.docs[0]
    }

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    if (!business.isVerified) {
      return NextResponse.json({ error: 'Business is pending verification' }, { status: 403 })
    }

    // Current business stats
    const currentStats = business.stats || {
      views: 0,
      googleClicks: 0,
      qrScans: 0,
    }

    // Session check for views & QR scans:
    // If user already viewed this business in the current browser session, do not count again on refresh.
    const sessionCookieName = `rn_session_${business.id}_view`
    const cookieHeader = req.headers.get('cookie') || ''
    const alreadyViewedInSession = cookieHeader.includes(`${sessionCookieName}=1`)

    if ((event === 'view' || event === 'qr_scan') && alreadyViewedInSession) {
      return NextResponse.json({
        success: true,
        alreadyTrackedInSession: true,
        stats: currentStats,
      })
    }

    const updatedStats = {
      views: currentStats.views || 0,
      googleClicks: currentStats.googleClicks || 0,
      qrScans: currentStats.qrScans || 0,
      lastVisitedAt: new Date().toISOString(),
    }

    if (event === 'view') {
      updatedStats.views += 1
    } else if (event === 'google_click') {
      updatedStats.googleClicks += 1
    } else if (event === 'qr_scan') {
      updatedStats.qrScans += 1
      updatedStats.views += 1 // Every QR scan also counts as a view
    }

    // Update aggregated stats on business
    await payload.update({
      collection: 'businesses',
      id: business.id,
      data: {
        stats: updatedStats,
      },
      context: { disableRevalidate: true },
      overrideAccess: true,
    })

    // Log the event in Analytics collection
    const userAgent = req.headers.get('user-agent') || undefined
    const referrer = req.headers.get('referer') || undefined

    await payload.create({
      collection: 'analytics',
      data: {
        business: business.id,
        event,
        rating: typeof rating === 'number' ? rating : undefined,
        source: source || 'web',
        locale: locale || undefined,
        userAgent,
        referrer,
      },
      overrideAccess: true,
    })

    const response = NextResponse.json({
      success: true,
      stats: updatedStats,
    })

    // If event is view or qr_scan, set session cookie (omitting maxAge/expires makes it a session cookie)
    if (event === 'view' || event === 'qr_scan') {
      response.cookies.set(sessionCookieName, '1', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
      })
    }

    return response
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Internal tracking error'
    console.error('Error tracking analytics event:', errorMsg)
    return NextResponse.json({ error: errorMsg }, { status: 500 })
  }
}
