import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getMailTransporter, sendInternalFeedbackNotification, getBaseSiteUrl } from '@/lib/email'
import { isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

const ALLOWED_SOURCES = new Set(['web', 'embed', 'qr'])
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const {
      businessId,
      slug,
      rating,
      feedback,
      customerName,
      customerEmail,
      customerPhone,
      source,
      locale,
    } = body as Record<string, unknown>

    if (!businessId && !slug) {
      return NextResponse.json({ error: 'Missing businessId or slug' }, { status: 400 })
    }

    const numericRating = typeof rating === 'number' ? Math.round(rating) : Number(rating)
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
    }

    const trimmedFeedback = typeof feedback === 'string' ? feedback.trim() : ''
    if (!trimmedFeedback) {
      return NextResponse.json({ error: 'Feedback message is required' }, { status: 400 })
    }
    if (trimmedFeedback.length > 5000) {
      return NextResponse.json(
        { error: 'Feedback message must be 5000 characters or less' },
        { status: 400 },
      )
    }

    const trimmedEmail = typeof customerEmail === 'string' ? customerEmail.trim() : ''
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 })
    }

    const trimmedName = typeof customerName === 'string' ? customerName.trim() : ''
    const trimmedPhone = typeof customerPhone === 'string' ? customerPhone.trim() : ''
    const validSource =
      typeof source === 'string' && ALLOWED_SOURCES.has(source)
        ? (source as 'web' | 'embed' | 'qr')
        : 'web'
    const validLocale = typeof locale === 'string' && locale.trim() ? locale.trim() : 'en'

    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    // Find business by id or slug
    let business: any = null
    if (typeof businessId === 'string' && businessId.trim()) {
      try {
        business = await payload.findByID({
          collection: 'businesses',
          id: businessId.trim(),
          depth: 1,
          overrideAccess: true,
        })
      } catch {
        // fallback to slug lookup
      }
    }

    if (!business && typeof slug === 'string' && slug.trim()) {
      const res = await payload.find({
        collection: 'businesses',
        where: { slug: { equals: slug.trim() } },
        depth: 1,
        limit: 1,
        overrideAccess: true,
      })
      business = res.docs[0]
    }

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    if (business.status && business.status !== 'active') {
      return NextResponse.json({ error: 'Business is currently inactive' }, { status: 403 })
    }

    if (!business.isVerified) {
      // Allow business owner or admin in preview mode; block public visitors
      let isOwnerOrAdmin = false
      try {
        const { user } = await payload.auth({ headers: req.headers })
        if (user) {
          const ownerId =
            typeof business.owner === 'object' && business.owner !== null
              ? (business.owner as { id: string }).id
              : business.owner
          isOwnerOrAdmin = isStaffUser(user) || String(ownerId) === String(user.id)
        }
      } catch {
        // ignore auth error
      }

      if (!isOwnerOrAdmin) {
        return NextResponse.json({ error: 'Business is pending verification' }, { status: 403 })
      }
    }

    // Create review in Reviews collection linked to business
    const createdReview = await payload.create({
      collection: 'reviews',
      data: {
        business: business.id,
        rating: numericRating,
        feedback: trimmedFeedback,
        customerName: trimmedName || undefined,
        customerEmail: trimmedEmail || undefined,
        customerPhone: trimmedPhone || undefined,
        source: validSource,
        locale: validLocale,
        status: 'new',
      },
      overrideAccess: true,
    })

    // Update internalReviews stat on business
    const currentStats = business.stats || {
      views: 0,
      googleClicks: 0,
      qrScans: 0,
      internalReviews: 0,
    }
    const updatedStats = {
      views: currentStats.views || 0,
      googleClicks: currentStats.googleClicks || 0,
      qrScans: currentStats.qrScans || 0,
      internalReviews: (currentStats.internalReviews || 0) + 1,
      lastVisitedAt: new Date().toISOString(),
    }

    await payload.update({
      collection: 'businesses',
      id: business.id,
      data: {
        stats: updatedStats,
      },
      context: { disableRevalidate: true },
      overrideAccess: true,
    })

    // Log internal_feedback event in Analytics collection
    const userAgent = req.headers.get('user-agent') || undefined
    const referrer = req.headers.get('referer') || undefined

    await payload.create({
      collection: 'analytics',
      data: {
        business: business.id,
        event: 'internal_feedback',
        rating: numericRating,
        source: validSource,
        locale: validLocale,
        userAgent,
        referrer,
      },
      overrideAccess: true,
    })

    // Notify business owner via email (only if SMTP is configured)
    if (getMailTransporter()) {
      const ownerEmail =
        typeof business.owner === 'object' && business.owner !== null && 'email' in business.owner
          ? (business.owner as { email?: string }).email
          : undefined
      const recipientEmail = business.email || ownerEmail
      if (recipientEmail) {
        try {
          await sendInternalFeedbackNotification({
            to: recipientEmail,
            businessName: business.name,
            businessId: String(business.id),
            rating: numericRating,
            feedback: trimmedFeedback,
            customerName: trimmedName || undefined,
            customerEmail: trimmedEmail || undefined,
            customerPhone: trimmedPhone || undefined,
            siteUrl: getBaseSiteUrl(),
          })
        } catch (err) {
          payload.logger?.error?.(
            `[Internal Feedback] Failed to send feedback notification email: ${err}`,
          )
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        review: {
          id: createdReview.id,
          business: business.id,
          rating: createdReview.rating,
          feedback: createdReview.feedback,
          status: createdReview.status,
          createdAt: createdReview.createdAt,
        },
        stats: updatedStats,
      },
      { status: 201 },
    )
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to save feedback'
    console.error('Error submitting internal feedback:', errorMsg)
    return NextResponse.json({ error: errorMsg }, { status: 500 })
  }
}
