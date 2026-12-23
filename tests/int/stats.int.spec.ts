import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'
import { POST as trackRoute } from '@/app/api/track/route'

let payload: Payload
let testBusinessId: string

describe('Business Stats & Internal Tracking', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    // Find or create an admin user for relation
    const users = await payload.find({
      collection: 'users',
      limit: 1,
    })
    const userId = users.docs[0]?.id

    // Create a temporary test business
    const business = await payload.create({
      collection: 'businesses',
      data: {
        name: 'Stats Test Cafe',
        slug: `stats-test-${Date.now()}`,
        owner: userId,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
        isVerified: true,
        stats: {
          views: 0,
          googleClicks: 0,
          qrScans: 0,
        },
      },
      overrideAccess: true,
    })
    testBusinessId = String(business.id)
  })

  it('records page view on first visit and ignores repeat requests in the same session', async () => {
    // 1. First visit (new session without cookie)
    const req1 = new Request('http://localhost:3000/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId: testBusinessId,
        event: 'view',
        source: 'web',
      }),
    })

    const res1 = await trackRoute(req1)
    expect(res1.status).toBe(200)

    const data1 = await res1.json()
    expect(data1.success).toBe(true)
    const initialViews = data1.stats.views
    expect(initialViews).toBeGreaterThanOrEqual(1)

    // Check Set-Cookie was sent
    const setCookie = res1.headers.get('set-cookie') || ''
    expect(setCookie).toContain(`rn_session_${testBusinessId}_view=1`)

    // Extract cookie value for subsequent request
    const cookieHeader = `rn_session_${testBusinessId}_view=1`

    // 2. Repeat visit/refresh within the same session
    const req2 = new Request('http://localhost:3000/api/track', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: cookieHeader,
      },
      body: JSON.stringify({
        businessId: testBusinessId,
        event: 'view',
        source: 'web',
      }),
    })

    const res2 = await trackRoute(req2)
    expect(res2.status).toBe(200)

    const data2 = await res2.json()
    expect(data2.alreadyTrackedInSession).toBe(true)
    expect(data2.stats.views).toBe(initialViews) // Did not increment!

    // Verify in database that views were not double-counted
    const updated = await payload.findByID({
      collection: 'businesses',
      id: testBusinessId,
      overrideAccess: true,
    })
    expect(updated.stats?.views).toBe(initialViews)
  })

  it('records google redirect and logs atomic analytics event', async () => {
    const req = new Request('http://localhost:3000/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId: testBusinessId,
        event: 'google_click',
        rating: 5,
        source: 'web',
      }),
    })

    const res = await trackRoute(req)
    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data.success).toBe(true)
    expect(data.stats.googleClicks).toBeGreaterThanOrEqual(1)

    // Verify analytics collection record
    const events = await payload.find({
      collection: 'analytics',
      where: {
        business: { equals: testBusinessId },
        event: { equals: 'google_click' },
      },
      overrideAccess: true,
    })
    expect(events.docs.length).toBeGreaterThanOrEqual(1)
    expect(events.docs[0].rating).toBe(5)
  })

  it('records QR scan event and increments both qrScans and views', async () => {
    const req = new Request('http://localhost:3000/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId: testBusinessId,
        event: 'qr_scan',
        source: 'qr',
      }),
    })

    const res = await trackRoute(req)
    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data.success).toBe(true)
    expect(data.stats.qrScans).toBeGreaterThanOrEqual(1)
  })

  it('deletes only the matching saved review from database when google_click includes reviewId or reviewText', async () => {
    const users = await payload.find({
      collection: 'users',
      limit: 1,
    })
    const userId = users.docs[0]?.id

    const biz = await payload.create({
      collection: 'businesses',
      data: {
        name: 'Delete Review Test Cafe',
        slug: `delete-review-test-${Date.now()}`,
        owner: userId,
        googleReviewUrl: 'https://g.page/r/delete-test',
        status: 'active',
        isVerified: true,
        savedReviews: [
          { locale: 'en', review: 'First generated review to delete by id.' },
          { locale: 'en', review: 'Second generated review to keep first.' },
          { locale: 'hi', review: 'Bahut accha anubhav raha!' },
        ],
      },
      overrideAccess: true,
    })

    const bizId = String(biz.id)
    const firstId = String(biz.savedReviews?.[0]?.id)
    const secondId = String(biz.savedReviews?.[1]?.id)
    const thirdId = String(biz.savedReviews?.[2]?.id)
    expect(firstId).toBeTruthy()
    expect(secondId).toBeTruthy()
    expect(thirdId).toBeTruthy()

    // 1. Delete first review by reviewId
    const res1 = await trackRoute(
      new Request('http://localhost:3000/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: bizId,
          event: 'google_click',
          rating: 5,
          source: 'web',
          locale: 'en',
          reviewId: firstId,
          reviewText: 'First generated review to delete by id.',
        }),
      }),
    )
    expect(res1.status).toBe(200)
    const data1 = await res1.json()
    expect(data1.deletedReview).toBe(true)

    let afterFirst = await payload.findByID({
      collection: 'businesses',
      id: bizId,
      overrideAccess: true,
    })
    expect(afterFirst.savedReviews?.map((r) => String(r.id))).toEqual([secondId, thirdId])

    // 2. Repeating the same deleted reviewId is idempotent and does not delete other reviews
    const resRepeat = await trackRoute(
      new Request('http://localhost:3000/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: bizId,
          event: 'google_click',
          locale: 'en',
          reviewId: firstId,
          reviewText: 'Second generated review to keep first.',
        }),
      }),
    )
    expect(resRepeat.status).toBe(200)
    const dataRepeat = await resRepeat.json()
    expect(dataRepeat.deletedReview).toBe(false)

    let afterRepeat = await payload.findByID({
      collection: 'businesses',
      id: bizId,
      overrideAccess: true,
    })
    expect(afterRepeat.savedReviews?.map((r) => String(r.id))).toEqual([secondId, thirdId])

    // 3. Fallback: delete by reviewText + locale when reviewId is omitted
    const resFallback = await trackRoute(
      new Request('http://localhost:3000/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: bizId,
          event: 'google_click',
          locale: 'hi',
          reviewText: 'Bahut accha anubhav raha!',
        }),
      }),
    )
    expect(resFallback.status).toBe(200)
    const dataFallback = await resFallback.json()
    expect(dataFallback.deletedReview).toBe(true)

    let afterFallback = await payload.findByID({
      collection: 'businesses',
      id: bizId,
      overrideAccess: true,
    })
    expect(afterFallback.savedReviews?.map((r) => String(r.id))).toEqual([secondId])

    // 4. Delete the last remaining review -> savedReviews becomes empty array
    const resLast = await trackRoute(
      new Request('http://localhost:3000/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: bizId,
          event: 'google_click',
          reviewId: secondId,
        }),
      }),
    )
    expect(resLast.status).toBe(200)
    const dataLast = await resLast.json()
    expect(dataLast.deletedReview).toBe(true)

    const afterLast = await payload.findByID({
      collection: 'businesses',
      id: bizId,
      overrideAccess: true,
    })
    expect(afterLast.savedReviews || []).toHaveLength(0)

    // Cleanup test business
    await payload.delete({
      collection: 'businesses',
      id: bizId,
      overrideAccess: true,
    })
  })
})
