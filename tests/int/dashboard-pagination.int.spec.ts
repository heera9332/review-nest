import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload
let testVendor: any
let restaurantCategoryId: string
let retailCategoryId: string
const testBusinessIds: string[] = []
let timestamp: number

describe('Vendor Dashboard Pagination & Partial Document Loading', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    timestamp = Date.now()

    // Create a dedicated vendor for pagination testing
    testVendor = await payload.create({
      collection: 'users',
      data: {
        email: `pagination-vendor-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Pagination Vendor',
      },
      overrideAccess: true,
    })

    const restaurantCat = await payload.find({
      collection: 'categories',
      where: { slug: { equals: 'restaurants-food' } },
      limit: 1,
      overrideAccess: true,
    })
    const retailCat = await payload.find({
      collection: 'categories',
      where: { slug: { equals: 'shopping-retail' } },
      limit: 1,
      overrideAccess: true,
    })
    restaurantCategoryId = String(restaurantCat.docs[0]?.id)
    retailCategoryId = String(retailCat.docs[0]?.id)

    // Seed 7 test businesses for this vendor with varied statuses and categories
    for (let i = 1; i <= 7; i++) {
      const biz = await payload.create({
        collection: 'businesses',
        data: {
          name: `Paginated Business ${i} - ${timestamp}`,
          slug: `page-biz-${i}-${timestamp}`,
          owner: testVendor.id,
          googleReviewUrl: `https://g.page/r/test-${i}`,
          status: i > 5 ? 'inactive' : 'active',
          category: i <= 3 ? restaurantCategoryId : retailCategoryId,
          stats: {
            views: i * 10,
            googleClicks: i * 2,
            qrScans: i,
          },
        },
        user: testVendor,
      })
      testBusinessIds.push(String(biz.id))
    }
  })

  it('queries only the requested page size and does not load complete results at once', async () => {
    const limit = 3
    const page1Res = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
        ],
      },
      depth: 1,
      limit,
      page: 1,
      sort: 'createdAt',
      overrideAccess: true,
    })

    // Confirms partial loading: only 3 documents returned out of 7
    expect(page1Res.docs.length).toBe(3)
    expect(page1Res.totalDocs).toBe(7)
    expect(page1Res.totalPages).toBe(3)
    expect(page1Res.page).toBe(1)
    expect(page1Res.hasNextPage).toBe(true)
    expect(page1Res.hasPrevPage).toBe(false)
    expect(page1Res.nextPage).toBe(2)
  })

  it('paginates to page 2 and page 3 with non-overlapping documents', async () => {
    const limit = 3

    const page1 = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
        ],
      },
      depth: 1,
      limit,
      page: 1,
      sort: 'createdAt',
      overrideAccess: true,
    })

    const page2 = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
        ],
      },
      depth: 1,
      limit,
      page: 2,
      sort: 'createdAt',
      overrideAccess: true,
    })

    const page3 = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
        ],
      },
      depth: 1,
      limit,
      page: 3,
      sort: 'createdAt',
      overrideAccess: true,
    })

    expect(page1.docs.length).toBe(3)
    expect(page2.docs.length).toBe(3)
    expect(page3.docs.length).toBe(1) // 7 total: 3 + 3 + 1

    expect(page2.page).toBe(2)
    expect(page2.hasPrevPage).toBe(true)
    expect(page2.hasNextPage).toBe(true)
    expect(page2.prevPage).toBe(1)
    expect(page2.nextPage).toBe(3)

    expect(page3.page).toBe(3)
    expect(page3.hasPrevPage).toBe(true)
    expect(page3.hasNextPage).toBe(false)
    expect(page3.nextPage).toBe(null)

    // Ensure documents on different pages do not overlap
    const page1Ids = page1.docs.map((d) => String(d.id))
    const page2Ids = page2.docs.map((d) => String(d.id))
    const page3Ids = page3.docs.map((d) => String(d.id))

    for (const id of page1Ids) {
      expect(page2Ids).not.toContain(id)
      expect(page3Ids).not.toContain(id)
    }
    for (const id of page2Ids) {
      expect(page3Ids).not.toContain(id)
    }
  })

  it('combines search queries with pagination without fetching all records', async () => {
    // Search for "restaurant" category via matching category IDs
    const matchingCats = await payload.find({
      collection: 'categories',
      where: {
        or: [
          { name: { contains: 'restaurant' } },
          { slug: { contains: 'restaurant' } },
        ],
      },
      depth: 0,
      limit: 50,
      overrideAccess: true,
    })
    const matchingCatIds = matchingCats.docs.map((c) => String(c.id))

    const searchRes = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
          {
            or: [
              { name: { contains: 'restaurant' } },
              { slug: { contains: 'restaurant' } },
              ...(matchingCatIds.length > 0 ? [{ category: { in: matchingCatIds } }] : []),
            ],
          },
        ],
      },
      depth: 1,
      limit: 2,
      page: 1,
      overrideAccess: true,
    })

    // 3 businesses have category "Restaurants & Food"
    expect(searchRes.totalDocs).toBe(3)
    expect(searchRes.totalPages).toBe(2)
    expect(searchRes.docs.length).toBe(2) // Only 2 loaded for page 1
    expect(searchRes.hasNextPage).toBe(true)
  })

  it('combines status filters with pagination', async () => {
    // Filter active businesses (5 of 7 are active)
    const activeRes = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
          { status: { equals: 'active' } },
        ],
      },
      depth: 1,
      limit: 2,
      page: 1,
      overrideAccess: true,
    })

    expect(activeRes.totalDocs).toBe(5)
    expect(activeRes.totalPages).toBe(3)
    expect(activeRes.docs.length).toBe(2)
    expect(activeRes.docs.every((d) => d.status === 'active')).toBe(true)
  })

  it('calculates lightweight overview stats across all vendor businesses without full document loading', async () => {
    const statsRes = await payload.find({
      collection: 'businesses',
      where: {
        and: [
          { owner: { equals: testVendor.id } },
          { id: { in: testBusinessIds } },
        ],
      },
      depth: 0,
      limit: 1000,
      pagination: false,
      select: {
        stats: true,
        status: true,
        googleReviewUrl: true,
      },
      overrideAccess: true,
    })

    const allDocs = statsRes.docs
    expect(allDocs.length).toBe(7)

    const totalViews = allDocs.reduce((acc, b) => acc + (b.stats?.views || 0), 0)
    const totalGoogleClicks = allDocs.reduce((acc, b) => acc + (b.stats?.googleClicks || 0), 0)
    const activeCount = allDocs.filter((b) => b.status === 'active').length

    // Views: 10 + 20 + 30 + 40 + 50 + 60 + 70 = 280
    expect(totalViews).toBe(280)
    // Clicks: 2 + 4 + 6 + 8 + 10 + 12 + 14 = 56
    expect(totalGoogleClicks).toBe(56)
    expect(activeCount).toBe(5)

    // Verify projection excluded large fields
    const firstDoc = allDocs[0] as any
    expect(firstDoc.savedReviews).toBeUndefined()
    expect(firstDoc.description).toBeUndefined()
  })
})
