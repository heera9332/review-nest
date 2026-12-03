// @vitest-environment node
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'
import {
  parseJsonReviews,
  parseCsvReviews,
  validateBulkReviews,
  generateFailedReviewsCsv,
} from '@/lib/bulk-reviews'
import { POST as bulkReviewsRoute, GET as getBulkHistoryRoute } from '@/app/api/businesses/[id]/bulk-reviews/route'

let payload: Payload
let vendorA: any
let vendorB: any
let adminUser: any
let businessA: any
let businessB: any

describe('Bulk Review Import Feature', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const timestamp = Date.now()

    // 1. Create Vendor A
    vendorA = await payload.create({
      collection: 'users',
      data: {
        email: `bulk-vendor-a-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Bulk Vendor A',
      },
      overrideAccess: true,
    })

    // 2. Create Vendor B
    vendorB = await payload.create({
      collection: 'users',
      data: {
        email: `bulk-vendor-b-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Bulk Vendor B',
      },
      overrideAccess: true,
    })

    // 3. Create Admin
    adminUser = await payload.create({
      collection: 'users',
      data: {
        email: `bulk-admin-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'admin',
        name: 'Bulk Admin',
      },
      overrideAccess: true,
    })

    // 4. Create Business owned by Vendor A with 1 pre-existing review
    businessA = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor A Cafe ${timestamp}`,
        slug: `vendor-a-cafe-${timestamp}`,
        owner: vendorA.id,
        googleReviewUrl: 'https://g.page/r/test-a',
        status: 'active',
        isVerified: true,
        savedReviews: [
          {
            locale: 'en',
            review: 'Pre-existing initial review for testing.',
          },
        ],
      },
      overrideAccess: true,
    })

    // 5. Create Business owned by Vendor B
    businessB = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor B Store ${timestamp}`,
        slug: `vendor-b-store-${timestamp}`,
        owner: vendorB.id,
        googleReviewUrl: 'https://g.page/r/test-b',
        status: 'active',
        isVerified: true,
      },
      overrideAccess: true,
    })
  })

  describe('JSON Parsing & Validation', () => {
    it('successfully parses valid JSON in object wrapper format', () => {
      const json = JSON.stringify({
        reviews: [
          { locale: 'en', review: 'First review' },
          { locale: 'hi', review: 'दूसरा रिव्यू' },
          { locale: 'gu', review: 'ત્રીજી સમીક્ષા' },
        ],
      })

      const res = parseJsonReviews(json)
      expect(res.error).toBeUndefined()
      expect(res.items).toHaveLength(3)
      expect(res.items[0].locale).toBe('en')
      expect(res.items[2].locale).toBe('gu')
    })

    it('successfully parses raw array JSON format', () => {
      const json = JSON.stringify([
        { locale: 'en', review: 'Direct array review 1' },
        { locale: 'fr', review: 'Direct array review 2' },
      ])

      const res = parseJsonReviews(json)
      expect(res.error).toBeUndefined()
      expect(res.items).toHaveLength(2)
    })

    it('returns a descriptive error for malformed JSON syntax', () => {
      const brokenJson = '{ reviews: [ { locale: "en", review: unquoted } ] }'
      const res = parseJsonReviews(brokenJson)
      expect(res.error).toBeDefined()
      expect(res.error).toContain('JSON Parse Error')
    })
  })

  describe('CSV Parsing & Edge Cases', () => {
    it('correctly parses RFC 4180 CSV with quotes and commas inside text', () => {
      const csv = `locale,review
en,"Great service, prompt delivery, and friendly staff."
hi,"बहुत अच्छी सेवा, धन्यवाद!"
gu,"ખૂબ જ સરસ, આભાર!"`

      const res = parseCsvReviews(csv)
      expect(res.error).toBeUndefined()
      expect(res.items).toHaveLength(3)
      expect(res.items[0].review).toBe('Great service, prompt delivery, and friendly staff.')
      expect(res.items[2].locale).toBe('gu')
    })

    it('correctly parses multiline reviews and escaped quotes inside CSV', () => {
      const csv = `locale,review
en,"This review spans
multiple lines
and has ""escaped quotes"" inside!"
es,"Excelente servicio."`

      const res = parseCsvReviews(csv)
      expect(res.error).toBeUndefined()
      expect(res.items).toHaveLength(2)
      expect(res.items[0].review).toContain('multiple lines')
      expect(res.items[0].review).toContain('"escaped quotes"')
    })

    it('returns an error if required headers (locale, review) are missing', () => {
      const brokenCsv = `wrong_header,content
en,"Some content"`

      const res = parseCsvReviews(brokenCsv)
      expect(res.error).toBeDefined()
      expect(res.error).toContain('Missing required CSV column header')
    })
  })

  describe('Business Validation Rules', () => {
    it('detects unsupported languages and empty reviews without discarding rows', () => {
      const items = [
        { locale: 'en', review: 'Valid English review' },
        { locale: 'xyz_invalid', review: 'Review with bad locale' },
        { locale: 'hi', review: '   ' }, // whitespace only
        { locale: '', review: 'Missing locale' },
      ]

      const val = validateBulkReviews(items)
      expect(val.totalCount).toBe(4)
      expect(val.validCount).toBe(1)
      expect(val.invalidCount).toBe(3)
      expect(val.rows[1].error).toContain('Unsupported language')
      expect(val.rows[2].error).toContain('Review content is required')
      expect(val.rows[3].error).toContain('Language / locale code is required')
    })

    it('detects duplicate reviews within the same import batch', () => {
      const items = [
        { locale: 'en', review: 'Unique review 1' },
        { locale: 'en', review: 'Duplicate review' },
        { locale: 'en', review: 'Duplicate review' }, // duplicate of row 2
      ]

      const val = validateBulkReviews(items)
      expect(val.totalCount).toBe(3)
      expect(val.validCount).toBe(2)
      expect(val.duplicateCount).toBe(1)
      expect(val.rows[2].isDuplicate).toBe(true)
      expect(val.rows[2].error).toContain('Duplicate review')
    })

    it('detects reviews that already exist in the target business profile', () => {
      const existing = [{ locale: 'en', review: 'Pre-existing initial review for testing.' }]
      const items = [
        { locale: 'en', review: 'Pre-existing initial review for testing.' }, // already in DB
        { locale: 'en', review: 'Brand new distinct review' },
      ]

      const val = validateBulkReviews(items, existing)
      expect(val.totalCount).toBe(2)
      expect(val.validCount).toBe(1)
      expect(val.duplicateCount).toBe(1)
      expect(val.rows[0].isDuplicate).toBe(true)
      expect(val.rows[0].error).toContain('already exists in this business profile')
    })

    it('formats failed rows into downloadable CSV accurately', () => {
      const failed = [
        { rowNumber: 2, locale: 'invalid_loc', review: 'Some review', error: 'Unsupported locale' },
      ]
      const csv = generateFailedReviewsCsv(failed)
      expect(csv).toContain('row,locale,review,reason')
      expect(csv).toContain('2,"invalid_loc","Some review","Unsupported locale"')
    })
  })

  describe('Bulk Import Backend API & Admin-Only Review Permissions', () => {
    it('prevents non-admin vendors from bulk importing reviews (even for their own business)', async () => {
      // Simulate Vendor A logging in
      const loginRes = await payload.login({
        collection: 'users',
        data: { email: vendorA.email, password: 'Password123!' },
      })
      const token = loginRes.token

      for (const targetBusiness of [businessA, businessB]) {
        const req = new Request(
          `http://localhost:3000/api/businesses/${targetBusiness.id}/bulk-reviews`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `JWT ${token}`,
              Cookie: `payload-token=${token}`,
              Origin: 'http://localhost:3000',
            },
            body: JSON.stringify({
              reviews: [{ locale: 'en', review: 'Vendor-attempted review import' }],
            }),
          },
        )

        const res = await bulkReviewsRoute(req, {
          params: Promise.resolve({ id: String(targetBusiness.id) }),
        })
        expect(res.status).toBe(403)
        const data = await res.json()
        expect(data.error).toContain('administrators')
      }

      const historyReq = new Request(
        `http://localhost:3000/api/businesses/${businessA.id}/bulk-reviews?page=1&limit=5`,
        {
          method: 'GET',
          headers: {
            Authorization: `JWT ${token}`,
            Cookie: `payload-token=${token}`,
            Origin: 'http://localhost:3000',
          },
        },
      )
      const historyRes = await getBulkHistoryRoute(historyReq, {
        params: Promise.resolve({ id: String(businessA.id) }),
      })
      expect(historyRes.status).toBe(403)
    })

    it('prevents vendors from adding or modifying savedReviews directly on Businesses', async () => {
      const createdByVendor = await payload.create({
        collection: 'businesses',
        data: {
          name: `Vendor No Reviews ${Date.now()}`,
          slug: `vendor-no-reviews-${Date.now()}`,
          owner: vendorA.id,
          googleReviewUrl: 'https://g.page/r/test-no-reviews',
          status: 'active',
          savedReviews: [{ locale: 'en', review: 'Should be stripped for vendor' }],
        },
        user: vendorA,
        overrideAccess: false,
      })

      expect(createdByVendor.savedReviews || []).toHaveLength(0)

      // Vendor also cannot overwrite existing savedReviews on businessA
      const updatedByVendor = await payload.update({
        collection: 'businesses',
        id: businessA.id,
        data: {
          savedReviews: [{ locale: 'en', review: 'Hijacked by vendor' }],
        },
        user: vendorA,
        overrideAccess: false,
      })

      expect(updatedByVendor.savedReviews).toHaveLength(1)
      expect(updatedByVendor.savedReviews?.[0]?.review).toBe(
        'Pre-existing initial review for testing.',
      )
    })

    it('allows Admin users to bulk import reviews into a business successfully', async () => {
      const loginRes = await payload.login({
        collection: 'users',
        data: { email: adminUser.email, password: 'Password123!' },
      })
      const token = loginRes.token

      const newReviews = [
        { locale: 'en', review: 'Admin Imported Review 1 - Great!' },
        { locale: 'hi', review: 'Admin Imported Review 2 - बहुत अच्छा!' },
        { locale: 'gu', review: 'Admin Imported Review 3 - ખૂબ જ સરસ!' },
      ]

      const req = new Request(`http://localhost:3000/api/businesses/${businessA.id}/bulk-reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `JWT ${token}`,
          Cookie: `payload-token=${token}`,
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          reviews: newReviews,
          format: 'json',
        }),
      })

      const res = await bulkReviewsRoute(req, {
        params: Promise.resolve({ id: String(businessA.id) }),
      })
      expect(res.status).toBe(200)

      const data = await res.json()
      expect(data.success).toBe(true)
      expect(data.importedCount).toBe(3)
      expect(data.failedCount).toBe(0)

      // Verify the reviews are stored in the business document
      const updatedBusiness = await payload.findByID({
        collection: 'businesses',
        id: businessA.id,
        overrideAccess: true,
      })

      const reviewsList = updatedBusiness.savedReviews || []
      // 1 pre-existing + 3 new = 4 total
      expect(reviewsList.length).toBeGreaterThanOrEqual(4)
      const guReview = reviewsList.find((r) => r.locale === 'gu')
      expect(guReview).toBeDefined()
      expect(guReview?.review).toBe('Admin Imported Review 3 - ખૂબ જ સરસ!')
    })

    it('allows Admin to retrieve audit history via GET API', async () => {
      const loginRes = await payload.login({
        collection: 'users',
        data: { email: adminUser.email, password: 'Password123!' },
      })
      const token = loginRes.token

      const req = new Request(
        `http://localhost:3000/api/businesses/${businessA.id}/bulk-reviews?page=1&limit=5`,
        {
          method: 'GET',
          headers: {
            Authorization: `JWT ${token}`,
            Cookie: `payload-token=${token}`,
            Origin: 'http://localhost:3000',
          },
        },
      )

      const res = await getBulkHistoryRoute(req, {
        params: Promise.resolve({ id: String(businessA.id) }),
      })
      expect(res.status).toBe(200)

      const historyData = await res.json()
      expect(historyData.docs).toBeDefined()
      expect(historyData.docs.length).toBeGreaterThanOrEqual(1)
      expect(historyData.docs[0].importedCount).toBeGreaterThanOrEqual(1)
    })
  })
})
