import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'
import { DEFAULT_BUSINESS_CATEGORIES } from '@/lib/categories'
import { up as runCategoriesMigration } from '@/migrations/20261220_045558_seed_and_link_categories'

let payload: Payload

describe('Categories collection & data-preserving migration', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('contains all 25 default categories in the database', async () => {
    const res = await payload.find({
      collection: 'categories',
      sort: 'order',
      limit: 100,
      overrideAccess: true,
    })

    const existingSlugs = new Set(res.docs.map((c) => c.slug))
    const existingNames = new Set(res.docs.map((c) => c.name))

    for (const def of DEFAULT_BUSINESS_CATEGORIES) {
      expect(existingSlugs.has(def.slug)).toBe(true)
      expect(existingNames.has(def.name)).toBe(true)
    }
  })

  it('has no unmigrated string categories left on businesses', async () => {
    const db = payload.db.connection?.db
    expect(db).toBeDefined()
    const leftover = await db!.collection('businesses').countDocuments({
      category: { $type: 'string' },
    })
    expect(leftover).toBe(0)
  })

  it('allows linking a business to a category and populates it', async () => {
    const timestamp = Date.now()
    const owner = await payload.create({
      collection: 'users',
      data: {
        email: `cat-owner-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Category Test Owner',
      },
      overrideAccess: true,
    })

    const catRes = await payload.find({
      collection: 'categories',
      where: { slug: { equals: 'healthcare-medical' } },
      limit: 1,
      overrideAccess: true,
    })
    const healthcareCat = catRes.docs[0]
    expect(healthcareCat).toBeDefined()

    const business = await payload.create({
      collection: 'businesses',
      data: {
        name: `Cat Clinic ${timestamp}`,
        slug: `cat-clinic-${timestamp}`,
        owner: owner.id,
        category: healthcareCat.id,
        googleReviewUrl: `https://g.page/r/cat-clinic-${timestamp}`,
        status: 'active',
      },
      overrideAccess: true,
    })

    const fetched = await payload.findByID({
      collection: 'businesses',
      id: business.id,
      depth: 1,
      overrideAccess: true,
    })

    expect(fetched.category).toBeTruthy()
    expect(typeof fetched.category).toBe('object')
    expect((fetched.category as { name: string }).name).toBe('Healthcare & Medical')

    // Cleanup synthetic records
    await payload.delete({ collection: 'businesses', id: business.id, overrideAccess: true })
    await payload.delete({ collection: 'users', id: owner.id, overrideAccess: true })
  })

  it('is idempotent and preserves unknown custom legacy category strings during migration', async () => {
    const db = payload.db.connection?.db!
    const businessesCol = db.collection('businesses')
    const categoriesCol = db.collection('categories')
    const timestamp = Date.now()
    const customCategoryName = `Artisanal Pottery ${timestamp}`
    const customSlug = `artisanal-pottery-${timestamp}`

    const insertRes = await businessesCol.insertOne({
      name: `Legacy Custom Biz ${timestamp}`,
      slug: `legacy-custom-biz-${timestamp}`,
      category: customCategoryName,
      googleReviewUrl: 'https://g.page/r/custom-legacy',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    try {
      await runCategoriesMigration({
        payload,
        req: {} as any,
      })

      const migratedBiz = await businessesCol.findOne({ _id: insertRes.insertedId })
      expect(migratedBiz).toBeTruthy()
      expect(typeof migratedBiz?.category).toBe('object')
      expect(migratedBiz?.legacyCategory).toBe(customCategoryName)

      const createdCat = await categoriesCol.findOne({ _id: migratedBiz?.category })
      expect(createdCat).toBeTruthy()
      expect(createdCat?.name).toBe(customCategoryName)
      expect(createdCat?.slug).toBe(customSlug)

      // Run a second time to verify idempotency
      const countBefore = await categoriesCol.countDocuments()
      await runCategoriesMigration({
        payload,
        req: {} as any,
      })
      const countAfter = await categoriesCol.countDocuments()
      expect(countAfter).toBe(countBefore)
    } finally {
      await businessesCol.deleteOne({ _id: insertRes.insertedId })
      await categoriesCol.deleteOne({ slug: customSlug })
    }
  })

  it('enforces public read and staff-only write access on categories', async () => {
    const timestamp = Date.now()
    const vendor = await payload.create({
      collection: 'users',
      data: {
        email: `cat-vendor-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Vendor User',
      },
      overrideAccess: true,
    })

    try {
      const publicRead = await payload.find({
        collection: 'categories',
        overrideAccess: false,
      })
      expect(publicRead.totalDocs).toBeGreaterThanOrEqual(25)

      await expect(
        payload.create({
          collection: 'categories',
          data: {
            name: `Forbidden Cat ${timestamp}`,
            slug: `forbidden-cat-${timestamp}`,
          },
          user: vendor,
          overrideAccess: false,
        }),
      ).rejects.toThrow()
    } finally {
      await payload.delete({ collection: 'users', id: vendor.id, overrideAccess: true })
    }
  })
})
