import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload, type Where } from 'payload'
import config from '@/payload.config'

export async function GET() {
  try {
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const whereClause: Where =
      user.role === 'admin'
        ? {}
        : { owner: { equals: user.id } }

    const res = await payload.find({
      collection: 'businesses',
      where: whereClause,
      depth: 1,
      limit: 100,
      overrideAccess: true,
      sort: '-createdAt',
    })

    return NextResponse.json({
      success: true,
      docs: res.docs,
    })
  } catch (err: unknown) {
    console.error('Fetch vendor businesses error:', err)
    return NextResponse.json(
      { error: 'Failed to retrieve businesses' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    const body = await req.json()
    const {
      name,
      slug: customSlug,
      category,
      description,
      email,
      phone,
      website,
      googleReviewUrl,
      status,
      address,
      settings,
      savedReviews,
      logo,
      banner,
    } = body

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Business name is required.' }, { status: 400 })
    }

    if (!googleReviewUrl || typeof googleReviewUrl !== 'string' || !googleReviewUrl.trim()) {
      return NextResponse.json(
        { error: 'Google Review URL (or Google Place ID) is required.' },
        { status: 400 }
      )
    }

    // Generate or sanitize slug
    const cleanSlug = (customSlug || name)
      .toString()
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || `biz-${Date.now()}`

    // Check if slug is already taken
    const existing = await payload.find({
      collection: 'businesses',
      where: { slug: { equals: cleanSlug } },
      limit: 1,
      overrideAccess: true,
    })

    const finalSlug = existing.docs.length > 0 ? `${cleanSlug}-${Date.now().toString().slice(-4)}` : cleanSlug

    const businessData = {
      name: name.trim(),
      slug: finalSlug,
      owner: user.id,
      category: category || 'other',
      description: description ? description.trim() : '',
      email: email ? email.trim() : undefined,
      phone: phone ? phone.trim() : undefined,
      website: website ? website.trim() : undefined,
      googleReviewUrl: googleReviewUrl.trim(),
      status: status || 'active',
      address: {
        street: address?.street || '',
        city: address?.city || '',
        state: address?.state || '',
        postalCode: address?.postalCode || '',
        country: address?.country || '',
      },
      settings: {
        primaryColor: settings?.primaryColor || '#1a73e8',
        showRatingStars: settings?.showRatingStars ?? true,
        showDescription: settings?.showDescription ?? true,
      },
      logo: logo || undefined,
      banner: banner || undefined,
      savedReviews: Array.isArray(savedReviews) && savedReviews.length > 0
        ? savedReviews.map((r: { locale?: string; review?: string }) => ({
            locale: (r.locale === 'hi' ? 'hi' : 'en') as 'en' | 'hi',
            review: (r.review || '').trim(),
          })).filter((r: { review: string }) => r.review.length > 0)
        : [
            {
              locale: 'en' as const,
              review: 'Great service, friendly staff, and very professional experience!',
            },
          ],
    }

    const doc = await payload.create({
      collection: 'businesses',
      data: businessData,
      overrideAccess: true,
    })

    return NextResponse.json({
      success: true,
      message: 'Business created successfully.',
      doc,
    })
  } catch (err: unknown) {
    console.error('Create business error:', err)
    const message = err instanceof Error ? err.message : 'Failed to create business'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
