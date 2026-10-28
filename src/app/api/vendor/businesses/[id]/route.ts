import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verify ownership
    const existing = await payload.findByID({
      collection: 'businesses',
      id,
      overrideAccess: true,
    })

    if (!existing) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const ownerId = typeof existing.owner === 'object' && existing.owner !== null
      ? (existing.owner as { id: string }).id
      : existing.owner

    if (user.role !== 'admin' && String(ownerId) !== String(user.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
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

    const updateData: Record<string, unknown> = {}

    if (name !== undefined) updateData.name = name.trim()
    if (category !== undefined) updateData.category = category
    if (description !== undefined) updateData.description = description.trim()
    if (email !== undefined) updateData.email = email.trim()
    if (phone !== undefined) updateData.phone = phone.trim()
    if (website !== undefined) updateData.website = website.trim()
    if (googleReviewUrl !== undefined) updateData.googleReviewUrl = googleReviewUrl.trim()
    if (status !== undefined) updateData.status = status

    if (customSlug) {
      const cleanSlug = customSlug
        .toString()
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
      if (cleanSlug && cleanSlug !== existing.slug) {
        updateData.slug = cleanSlug
      }
    }

    if (address !== undefined) {
      updateData.address = {
        street: address.street ?? existing.address?.street ?? '',
        city: address.city ?? existing.address?.city ?? '',
        state: address.state ?? existing.address?.state ?? '',
        postalCode: address.postalCode ?? existing.address?.postalCode ?? '',
        country: address.country ?? existing.address?.country ?? '',
      }
    }

    if (settings !== undefined) {
      updateData.settings = {
        primaryColor: settings.primaryColor ?? existing.settings?.primaryColor ?? '#1a73e8',
        showRatingStars: settings.showRatingStars ?? existing.settings?.showRatingStars ?? true,
        showDescription: settings.showDescription ?? existing.settings?.showDescription ?? true,
      }
    }

    if (Array.isArray(savedReviews)) {
      updateData.savedReviews = savedReviews
        .map((r: { locale?: string; review?: string }) => ({
          locale: (r.locale === 'hi' ? 'hi' : 'en') as 'en' | 'hi',
          review: (r.review || '').trim(),
        }))
        .filter((r: { review: string }) => r.review.length > 0)
    }

    if (logo !== undefined) updateData.logo = logo || null
    if (banner !== undefined) updateData.banner = banner || null

    const updated = await payload.update({
      collection: 'businesses',
      id,
      data: updateData,
      overrideAccess: true,
    })

    return NextResponse.json({
      success: true,
      message: 'Business updated successfully.',
      doc: updated,
    })
  } catch (err: unknown) {
    console.error('Update business error:', err)
    const message = err instanceof Error ? err.message : 'Failed to update business'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await payload.findByID({
      collection: 'businesses',
      id,
      overrideAccess: true,
    })

    if (!existing) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const ownerId = typeof existing.owner === 'object' && existing.owner !== null
      ? (existing.owner as { id: string }).id
      : existing.owner

    if (user.role !== 'admin' && String(ownerId) !== String(user.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await payload.delete({
      collection: 'businesses',
      id,
      overrideAccess: true,
    })

    return NextResponse.json({
      success: true,
      message: 'Business deleted successfully.',
    })
  } catch (err: unknown) {
    console.error('Delete business error:', err)
    const message = err instanceof Error ? err.message : 'Failed to delete business'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
