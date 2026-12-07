import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { validateBulkReviews, type RawReviewItem } from '@/lib/bulk-reviews'
import { isStaffUser } from '@/lib/roles'

export const dynamic = 'force-dynamic'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    let headers: Headers = req.headers
    if (!headers) {
      try {
        headers = await getHeaders()
      } catch {
        headers = new Headers()
      }
    }
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required to import reviews.' },
        { status: 401 },
      )
    }

    if (!isStaffUser(user)) {
      return NextResponse.json(
        { error: 'Only administrators or employees can add or bulk import reviews.' },
        { status: 403 },
      )
    }

    // 1. Fetch target business
    let business: any
    try {
      business = await payload.findByID({
        collection: 'businesses',
        id,
        overrideAccess: true,
      })
    } catch {
      return NextResponse.json({ error: 'Business not found.' }, { status: 404 })
    }

    if (!business) {
      return NextResponse.json({ error: 'Business not found.' }, { status: 404 })
    }

    // 2. Vendor ownership authorization check
    const ownerId =
      typeof business.owner === 'object' && business.owner !== null
        ? business.owner.id
        : business.owner

    if (!isStaffUser(user) && String(ownerId) !== String(user.id)) {
      return NextResponse.json(
        { error: 'You do not have permission to manage this business.' },
        { status: 403 },
      )
    }

    // 3. Parse input body
    const body = await req.json()
    const rawReviews: RawReviewItem[] = Array.isArray(body?.reviews)
      ? body.reviews
      : []
    const format = body?.format === 'csv' ? 'csv' : 'json'

    if (rawReviews.length === 0) {
      return NextResponse.json(
        { error: 'No review records provided in request body.' },
        { status: 400 },
      )
    }

    if (rawReviews.length > 1000) {
      return NextResponse.json(
        { error: 'Batch size exceeds maximum limit of 1000 reviews per import.' },
        { status: 400 },
      )
    }

    // 4. Perform rigorous server-side validation against existing reviews
    const existingReviews: Array<{ locale: string; review: string }> =
      Array.isArray(business.savedReviews) ? business.savedReviews : []

    const validation = validateBulkReviews(rawReviews, existingReviews)

    const validRecords = validation.rows.filter((r) => r.isValid)
    const failedRecords = validation.rows.filter((r) => !r.isValid)

    if (validRecords.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No valid records to import. All rows failed validation or were duplicates.',
          totalSubmitted: rawReviews.length,
          importedCount: 0,
          failedCount: failedRecords.length,
          duplicateCount: validation.duplicateCount,
          failedRecords: failedRecords.map((f) => ({
            row: f.rowNumber,
            locale: f.locale,
            review: f.review,
            reason: f.error || 'Validation failed',
          })),
        },
        { status: 400 },
      )
    }

    // 5. Append valid reviews to business profile
    const newItems = validRecords.map((r) => ({
      locale: r.locale,
      review: r.review,
    }))

    const updatedReviews = [...existingReviews, ...newItems]

    await payload.update({
      collection: 'businesses',
      id: business.id,
      data: {
        savedReviews: updatedReviews as any,
      },
      overrideAccess: true,
    })

    // 6. Record import transaction in review-imports collection
    try {
      await payload.create({
        collection: 'review-imports',
        data: {
          business: business.id,
          vendor: user.id,
          format,
          totalSubmitted: rawReviews.length,
          importedCount: validRecords.length,
          failedCount: failedRecords.length,
          duplicateCount: validation.duplicateCount,
          failedRecords: failedRecords.map((f) => ({
            row: f.rowNumber,
            locale: f.locale,
            review: f.review,
            reason: f.error || 'Validation error',
          })),
        },
        overrideAccess: true,
      })
    } catch (logErr) {
      console.error('Failed to log review import history record:', logErr)
    }

    return NextResponse.json({
      success: true,
      totalSubmitted: rawReviews.length,
      importedCount: validRecords.length,
      failedCount: failedRecords.length,
      duplicateCount: validation.duplicateCount,
      failedRecords: failedRecords.map((f) => ({
        row: f.rowNumber,
        locale: f.locale,
        review: f.review,
        reason: f.error || 'Validation error',
      })),
      business: {
        id: business.id,
        name: business.name,
        totalSavedReviews: updatedReviews.length,
      },
    })
  } catch (err: any) {
    console.error('Bulk review import API error:', err)
    return NextResponse.json(
      { error: err?.message || 'Internal server error while importing reviews.' },
      { status: 500 },
    )
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    let headers: Headers = req.headers
    if (!headers) {
      try {
        headers = await getHeaders()
      } catch {
        headers = new Headers()
      }
    }
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!isStaffUser(user)) {
      return NextResponse.json(
        { error: 'Only administrators or employees can access bulk review import history.' },
        { status: 403 },
      )
    }

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const limit = Math.max(1, Math.min(20, parseInt(searchParams.get('limit') || '5', 10) || 5))

    const history = await payload.find({
      collection: 'review-imports',
      where: {
        and: [
          { business: { equals: id } },
          ...(isStaffUser(user) ? [] : [{ vendor: { equals: user.id } }]),
        ],
      },
      sort: '-createdAt',
      page,
      limit,
      overrideAccess: true,
    })

    return NextResponse.json(history)
  } catch (err: any) {
    console.error('Failed to fetch review import history:', err)
    return NextResponse.json({ error: err?.message || 'Failed to fetch history' }, { status: 500 })
  }
}
