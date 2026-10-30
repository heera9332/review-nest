import { getPayload, Payload, type Where } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload
let vendorA: any
let vendorB: any
let businessA: any
let businessB: any

describe('Multi-Tenant Vendor Data Isolation', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const timestamp = Date.now()

    // 1. Create Vendor A
    vendorA = await payload.create({
      collection: 'users',
      data: {
        email: `vendor-a-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Vendor A',
      },
      overrideAccess: true,
    })

    // 2. Create Vendor B
    vendorB = await payload.create({
      collection: 'users',
      data: {
        email: `vendor-b-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Vendor B',
      },
      overrideAccess: true,
    })

    // 3. Create Business owned by Vendor A
    businessA = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor A's Store ${timestamp}`,
        slug: `vendor-a-store-${timestamp}`,
        owner: vendorA.id,
        googleReviewUrl: 'https://g.page/r/vendor-a',
        status: 'active',
      },
      user: vendorA,
    })

    // 4. Create Business owned by Vendor B
    businessB = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor B's Store ${timestamp}`,
        slug: `vendor-b-store-${timestamp}`,
        owner: vendorB.id,
        googleReviewUrl: 'https://g.page/r/vendor-b',
        status: 'active',
      },
      user: vendorB,
    })
  })

  it('correctly associates businesses with their respective vendor owners', () => {
    const ownerAId = typeof businessA.owner === 'object' ? businessA.owner.id : businessA.owner
    const ownerBId = typeof businessB.owner === 'object' ? businessB.owner.id : businessB.owner

    expect(String(ownerAId)).toBe(String(vendorA.id))
    expect(String(ownerBId)).toBe(String(vendorB.id))
    expect(String(ownerAId)).not.toBe(String(ownerBId))
  })

  it('restricts find queries for Vendor A to only Vendor A businesses', async () => {
    const resA = await payload.find({
      collection: 'businesses',
      user: vendorA,
      overrideAccess: false,
    })

    const foundIds = resA.docs.map((doc) => String(doc.id))
    expect(foundIds).toContain(String(businessA.id))
    expect(foundIds).not.toContain(String(businessB.id))
  })

  it('restricts find queries for Vendor B to only Vendor B businesses', async () => {
    const resB = await payload.find({
      collection: 'businesses',
      user: vendorB,
      overrideAccess: false,
    })

    const foundIds = resB.docs.map((doc) => String(doc.id))
    expect(foundIds).toContain(String(businessB.id))
    expect(foundIds).not.toContain(String(businessA.id))
  })

  it('enforces owner-scoped queries in dashboard server components', async () => {
    // Simulating Dashboard and Sidebar query logic
    const whereA: Where | undefined =
      vendorA.role === 'admin' ? undefined : { owner: { equals: vendorA.id } }
    const dashboardQueryA = await payload.find({
      collection: 'businesses',
      where: whereA,
      overrideAccess: true,
    })

    const idsForA = dashboardQueryA.docs.map((doc) => String(doc.id))
    expect(idsForA).toContain(String(businessA.id))
    expect(idsForA).not.toContain(String(businessB.id))

    const whereB: Where | undefined =
      vendorB.role === 'admin' ? undefined : { owner: { equals: vendorB.id } }
    const dashboardQueryB = await payload.find({
      collection: 'businesses',
      where: whereB,
      overrideAccess: true,
    })

    const idsForB = dashboardQueryB.docs.map((doc) => String(doc.id))
    expect(idsForB).toContain(String(businessB.id))
    expect(idsForB).not.toContain(String(businessA.id))
  })

  it('prevents Vendor A from updating Vendor B business', async () => {
    let updateFailed = false
    try {
      await payload.update({
        collection: 'businesses',
        id: businessB.id,
        data: {
          name: 'Hacked by Vendor A',
        },
        user: vendorA,
        overrideAccess: false,
      })
    } catch {
      updateFailed = true
    }

    // Verify name was not modified
    const checkB = await payload.findByID({
      collection: 'businesses',
      id: businessB.id,
      overrideAccess: true,
    })
    expect(checkB.name).not.toBe('Hacked by Vendor A')
  })
})
