import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { POST as feedbackRoute } from '@/app/api/feedback/route'
import {
  PublicReviewView,
  type PublicBusinessData,
} from '@/components/public-review/PublicReviewView'

describe('Internal Feedback System & Reviews Collection', () => {
  const mockBusiness: PublicBusinessData = {
    id: 'biz-ui-123',
    name: 'Oceanview Bistro',
    slug: 'oceanview-bistro',
    googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ocean123',
    savedReviews: [
      { id: 'rev-1', locale: 'en', review: 'Great food and lovely atmosphere!' },
    ],
  }

  beforeEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanup()
    sessionStorage.clear()
  })

  describe('PublicReviewView star routing', () => {
    it('shows Google Review CTA for 4 and 5 stars and hides internal feedback form', () => {
      render(<PublicReviewView business={mockBusiness} />)

      // Default is 5 stars -> Google CTA shown
      expect(screen.getByRole('button', { name: /Review Us on Google/i })).toBeDefined()
      expect(screen.queryByRole('button', { name: /Submit Private Feedback/i })).toBeNull()

      // Selecting 4 stars keeps Google Review CTA
      fireEvent.click(screen.getByRole('button', { name: 'Rate 4 stars' }))
      expect(screen.getByRole('button', { name: /Review Us on Google/i })).toBeDefined()
      expect(screen.queryByRole('button', { name: /Submit Private Feedback/i })).toBeNull()
    })

    it('redirects to internal feedback form instead of Google Review when rating < 4 stars and saves feedback', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          review: { id: 'r-1', rating: 2, status: 'new' },
        }),
      })
      vi.stubGlobal('fetch', fetchMock)

      render(<PublicReviewView business={mockBusiness} />)

      // Click 2 stars (< 4)
      fireEvent.click(screen.getByRole('button', { name: 'Rate 2 stars' }))

      // Google Review button must NOT be rendered
      expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()
      expect(screen.queryByText(/Suggested Review/i)).toBeNull()

      // Internal feedback form IS rendered
      const feedbackInput = screen.getByLabelText(/Tell us what went wrong/i) as HTMLTextAreaElement
      const nameInput = screen.getByLabelText(/Your Name/i) as HTMLInputElement
      const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement
      const submitBtn = screen.getByRole('button', { name: /Submit Private Feedback/i })

      expect(feedbackInput).toBeDefined()
      expect(submitBtn).toBeDefined()

      // Fill and submit
      fireEvent.change(feedbackInput, { target: { value: 'Service was very slow tonight.' } })
      fireEvent.change(nameInput, { target: { value: 'Alice Smith' } })
      fireEvent.change(emailInput, { target: { value: 'alice@example.com' } })
      fireEvent.click(submitBtn)

      await waitFor(() => {
        const feedbackCalls = fetchMock.mock.calls.filter(([url]) => url === '/api/feedback')
        expect(feedbackCalls.length).toBe(1)
      })

      const feedbackCall = fetchMock.mock.calls.find(([url]) => url === '/api/feedback')!
      const [url, options] = feedbackCall
      expect(url).toBe('/api/feedback')
      expect(options.method).toBe('POST')
      const body = JSON.parse(options.body)
      expect(body.businessId).toBe(mockBusiness.id)
      expect(body.rating).toBe(2)
      expect(body.feedback).toBe('Service was very slow tonight.')
      expect(body.customerName).toBe('Alice Smith')
      expect(body.customerEmail).toBe('alice@example.com')

      // Confirmation view appears
      await waitFor(() => {
        expect(screen.getByText(/Thank you for your feedback!/i)).toBeDefined()
      })
    })

    it('restores Google Review CTA if user switches back to 4 or 5 stars before submitting', () => {
      render(<PublicReviewView business={mockBusiness} />)

      fireEvent.click(screen.getByRole('button', { name: 'Rate 3 stars' }))
      expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()
      expect(screen.getByRole('button', { name: /Submit Private Feedback/i })).toBeDefined()

      fireEvent.click(screen.getByRole('button', { name: 'Rate 5 stars' }))
      expect(screen.getByRole('button', { name: /Review Us on Google/i })).toBeDefined()
      expect(screen.queryByRole('button', { name: /Submit Private Feedback/i })).toBeNull()
    })

    it('renders internal feedback form directly when initialRating < 4', () => {
      render(<PublicReviewView business={mockBusiness} initialRating={1} />)
      expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()
      expect(screen.getByRole('button', { name: /Submit Private Feedback/i })).toBeDefined()
    })
  })

  describe('Reviews collection, Business link, and /api/feedback endpoint', () => {
    let payload: Payload
    let vendorA: any
    let vendorB: any
    let verifiedBusinessA: any
    let unverifiedBusinessA: any
    let verifiedBusinessB: any
    let createdReviewId: string

    beforeAll(async () => {
      const payloadConfig = await config
      payload = await getPayload({ config: payloadConfig })

      const ts = Date.now()

      vendorA = await payload.create({
        collection: 'users',
        data: {
          email: `fb-vendor-a-${ts}@example.com`,
          password: 'Password123!',
          role: 'vendor',
          name: 'Feedback Vendor A',
        },
        overrideAccess: true,
      })

      vendorB = await payload.create({
        collection: 'users',
        data: {
          email: `fb-vendor-b-${ts}@example.com`,
          password: 'Password123!',
          role: 'vendor',
          name: 'Feedback Vendor B',
        },
        overrideAccess: true,
      })

      verifiedBusinessA = await payload.create({
        collection: 'businesses',
        data: {
          name: `Feedback Cafe A ${ts}`,
          slug: `fb-cafe-a-${ts}`,
          owner: vendorA.id,
          googleReviewUrl: 'https://g.page/r/fb-a',
          status: 'active',
          isVerified: true,
        },
        overrideAccess: true,
      })

      unverifiedBusinessA = await payload.create({
        collection: 'businesses',
        data: {
          name: `Unverified Cafe A ${ts}`,
          slug: `unverified-cafe-a-${ts}`,
          owner: vendorA.id,
          googleReviewUrl: 'https://g.page/r/unverified-a',
          status: 'active',
          isVerified: false,
        },
        overrideAccess: true,
      })

      verifiedBusinessB = await payload.create({
        collection: 'businesses',
        data: {
          name: `Feedback Cafe B ${ts}`,
          slug: `fb-cafe-b-${ts}`,
          owner: vendorB.id,
          googleReviewUrl: 'https://g.page/r/fb-b',
          status: 'active',
          isVerified: true,
        },
        overrideAccess: true,
      })
    })

    it('rejects invalid feedback payloads with 400', async () => {
      const missingFeedbackReq = new Request('http://localhost:3000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: verifiedBusinessA.id,
          rating: 2,
          feedback: '   ',
        }),
      })
      const res1 = await feedbackRoute(missingFeedbackReq)
      expect(res1.status).toBe(400)

      const invalidRatingReq = new Request('http://localhost:3000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: verifiedBusinessA.id,
          rating: 9,
          feedback: 'Test feedback',
        }),
      })
      const res2 = await feedbackRoute(invalidRatingReq)
      expect(res2.status).toBe(400)
    })

    it('rejects public feedback submissions for unverified businesses', async () => {
      const req = new Request('http://localhost:3000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: unverifiedBusinessA.id,
          rating: 2,
          feedback: 'Cannot submit to unverified page as guest',
        }),
      })
      const res = await feedbackRoute(req)
      expect(res.status).toBe(403)
    })

    it('saves internal feedback in reviews collection, links it to business, and increments stats', async () => {
      const req = new Request('http://localhost:3000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: verifiedBusinessA.id,
          rating: 3,
          feedback: 'Waiting time was 25 minutes.',
          customerName: 'Bob Tester',
          customerEmail: 'bob@example.com',
          customerPhone: '+15551234567',
          source: 'qr',
          locale: 'en',
        }),
      })

      const res = await feedbackRoute(req)
      expect(res.status).toBe(201)

      const data = await res.json()
      expect(data.success).toBe(true)
      expect(data.review.rating).toBe(3)
      expect(data.review.status).toBe('new')
      expect(data.stats.internalReviews).toBe(1)
      createdReviewId = String(data.review.id)

      // Verify record in Reviews collection
      const reviewDoc = await payload.findByID({
        collection: 'reviews',
        id: createdReviewId,
        depth: 1,
        overrideAccess: true,
      })
      expect(reviewDoc).toBeDefined()
      expect(reviewDoc.feedback).toBe('Waiting time was 25 minutes.')
      expect(reviewDoc.customerName).toBe('Bob Tester')
      expect(reviewDoc.source).toBe('qr')
      const linkedBizId =
        typeof reviewDoc.business === 'object' && reviewDoc.business !== null
          ? reviewDoc.business.id
          : reviewDoc.business
      expect(String(linkedBizId)).toBe(String(verifiedBusinessA.id))

      // Verify reverse link via Businesses join field
      const bizDoc = await payload.findByID({
        collection: 'businesses',
        id: verifiedBusinessA.id,
        depth: 1,
        overrideAccess: true,
      })
      expect(bizDoc.stats?.internalReviews).toBe(1)
      const joinedReviews = (bizDoc as any).reviews?.docs || []
      expect(joinedReviews.some((r: any) => String(r.id || r) === createdReviewId)).toBe(true)

      // Verify analytics event was logged
      const analyticsRes = await payload.find({
        collection: 'analytics',
        where: {
          and: [
            { business: { equals: verifiedBusinessA.id } },
            { event: { equals: 'internal_feedback' } },
          ],
        },
        overrideAccess: true,
      })
      expect(analyticsRes.docs.length).toBeGreaterThanOrEqual(1)
      expect(analyticsRes.docs[0].rating).toBe(3)
    })

    it('enforces multi-tenant isolation and blocks unauthenticated reads on reviews', async () => {
      // Create a review for Business B
      const reviewB = await payload.create({
        collection: 'reviews',
        data: {
          business: verifiedBusinessB.id,
          rating: 1,
          feedback: 'Private feedback for Vendor B only',
          status: 'new',
        },
        overrideAccess: true,
      })

      // 1. Unauthenticated guest cannot read reviews
      let guestReadForbidden = false
      try {
        await payload.find({
          collection: 'reviews',
          overrideAccess: false,
        })
      } catch {
        guestReadForbidden = true
      }
      expect(guestReadForbidden).toBe(true)

      // 2. Vendor A only sees Vendor A reviews
      const vendorARead = await payload.find({
        collection: 'reviews',
        user: vendorA,
        overrideAccess: false,
      })
      const vendorAIds = vendorARead.docs.map((d) => String(d.id))
      expect(vendorAIds).toContain(createdReviewId)
      expect(vendorAIds).not.toContain(String(reviewB.id))

      // 3. Vendor A cannot update Vendor B's review
      let updateFailed = false
      try {
        await payload.update({
          collection: 'reviews',
          id: reviewB.id,
          data: { status: 'resolved' },
          user: vendorA,
          overrideAccess: false,
        })
      } catch {
        updateFailed = true
      }
      expect(updateFailed).toBe(true)

      // 4. Vendor A CAN update Vendor A's review status
      const updatedA = await payload.update({
        collection: 'reviews',
        id: createdReviewId,
        data: { status: 'resolved', ownerNotes: 'Called customer and offered discount.' },
        user: vendorA,
        overrideAccess: false,
      })
      expect(updatedA.status).toBe('resolved')
      expect(updatedA.ownerNotes).toBe('Called customer and offered discount.')
    })
  })
})
