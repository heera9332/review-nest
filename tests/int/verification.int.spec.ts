import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'
import { Users } from '@/collections/Users'

let payload: Payload
let adminUser: any
let employeeUser: any
let vendorUser: any

describe('Business Verification & Public Visibility', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const timestamp = Date.now()

    // 1. Create an Admin user
    adminUser = await payload.create({
      collection: 'users',
      data: {
        email: `admin-verif-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'admin',
        name: 'Admin Verifier',
      },
      overrideAccess: true,
    })

    // 2. Create an Employee user
    employeeUser = await payload.create({
      collection: 'users',
      data: {
        email: `employee-verif-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'employee',
        name: 'Employee Staff',
      },
      overrideAccess: true,
    })

    // 3. Create a Vendor user
    vendorUser = await payload.create({
      collection: 'users',
      data: {
        email: `vendor-verif-${timestamp}@example.com`,
        password: 'Password123!',
        role: 'vendor',
        name: 'Vendor Verifier',
      },
      overrideAccess: true,
    })
  })

  it('prevents vendors from self-verifying when creating a business', async () => {
    const timestamp = Date.now()
    const business = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor Store ${timestamp}`,
        slug: `vendor-store-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
        // Attempting to self-verify as a vendor:
        isVerified: true,
      } as any,
      user: vendorUser,
      overrideAccess: false,
    })

    expect(business.isVerified).toBe(false)
  })

  it('prevents vendors from self-verifying when updating an existing business', async () => {
    const timestamp = Date.now()
    const business = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor Store Update ${timestamp}`,
        slug: `vendor-store-update-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
      },
      user: vendorUser,
      overrideAccess: false,
    })

    expect(business.isVerified).toBe(false)

    // Vendor attempts to update isVerified to true
    const updated = await payload.update({
      collection: 'businesses',
      id: business.id,
      data: {
        isVerified: true,
      } as any,
      user: vendorUser,
      overrideAccess: false,
    })

    expect(updated.isVerified).toBe(false)
  })

  it('allows an administrator to verify a business', async () => {
    const timestamp = Date.now()
    const business = await payload.create({
      collection: 'businesses',
      data: {
        name: `Pending Business ${timestamp}`,
        slug: `pending-business-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
      },
      user: vendorUser,
      overrideAccess: false,
    })

    expect(business.isVerified).toBe(false)

    // Admin verifies the business
    const verified = await payload.update({
      collection: 'businesses',
      id: business.id,
      data: {
        isVerified: true,
      },
      user: adminUser,
      overrideAccess: false,
    })

    expect(verified.isVerified).toBe(true)
  })

  it('allows an administrator to revoke verification of a business', async () => {
    const timestamp = Date.now()
    const business = await payload.create({
      collection: 'businesses',
      data: {
        name: `Verified Business ${timestamp}`,
        slug: `verified-business-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
        isVerified: true,
      },
      user: adminUser,
      overrideAccess: false,
    })

    expect(business.isVerified).toBe(true)

    // Admin revokes verification
    const unverified = await payload.update({
      collection: 'businesses',
      id: business.id,
      data: {
        isVerified: false,
      },
      user: adminUser,
      overrideAccess: false,
    })

    expect(unverified.isVerified).toBe(false)
  })

  it('shows only verified active businesses to unauthenticated public visitors', async () => {
    const timestamp = Date.now()

    // Create 1 unverified active business
    const unverifiedBusiness = await payload.create({
      collection: 'businesses',
      data: {
        name: `Unverified Public Test ${timestamp}`,
        slug: `unverified-public-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
      },
      user: vendorUser,
      overrideAccess: false,
    })

    // Create 1 verified active business
    const verifiedBusiness = await payload.create({
      collection: 'businesses',
      data: {
        name: `Verified Public Test ${timestamp}`,
        slug: `verified-public-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
        isVerified: true,
      },
      user: adminUser,
      overrideAccess: false,
    })

    // Create 1 verified inactive business
    const inactiveBusiness = await payload.create({
      collection: 'businesses',
      data: {
        name: `Inactive Verified Public Test ${timestamp}`,
        slug: `inactive-verified-public-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'inactive',
        isVerified: true,
      },
      user: adminUser,
      overrideAccess: false,
    })

    // Public visitor querying without a user:
    const publicResults = await payload.find({
      collection: 'businesses',
      overrideAccess: false,
    })

    const publicIds = publicResults.docs.map((doc) => String(doc.id))

    // Verified active business MUST be visible publicly
    expect(publicIds).toContain(String(verifiedBusiness.id))

    // Unverified business MUST NOT be visible publicly
    expect(publicIds).not.toContain(String(unverifiedBusiness.id))

    // Inactive business MUST NOT be visible publicly
    expect(publicIds).not.toContain(String(inactiveBusiness.id))
  })

  it('allows vendors to view their own unverified businesses in their dashboard', async () => {
    const timestamp = Date.now()
    const vendorBusiness = await payload.create({
      collection: 'businesses',
      data: {
        name: `Vendor Own Unverified ${timestamp}`,
        slug: `vendor-own-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
      },
      user: vendorUser,
      overrideAccess: false,
    })

    const vendorResults = await payload.find({
      collection: 'businesses',
      user: vendorUser,
      overrideAccess: false,
    })

    const vendorDocIds = vendorResults.docs.map((d) => String(d.id))
    expect(vendorDocIds).toContain(String(vendorBusiness.id))
  })

  it('allows admins to view all businesses regardless of verification status', async () => {
    const timestamp = Date.now()
    const unverifiedDoc = await payload.create({
      collection: 'businesses',
      data: {
        name: `Admin Check Unverified ${timestamp}`,
        slug: `admin-check-unverified-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
      },
      user: vendorUser,
      overrideAccess: false,
    })

    const adminResults = await payload.find({
      collection: 'businesses',
      user: adminUser,
      overrideAccess: false,
    })

    const adminDocIds = adminResults.docs.map((d) => String(d.id))
    expect(adminDocIds).toContain(String(unverifiedDoc.id))
  })

  it('grants employee admin-like powers across collections and globals except business verification', async () => {
    const timestamp = Date.now()

    // Employee can access Payload Admin UI
    const canAccessAdminUI = await Users.access?.admin?.({
      req: { user: employeeUser } as any,
    })
    expect(canAccessAdminUI).toBe(true)

    // Employee can create a business for another owner and set savedReviews, but cannot verify it
    const createdByEmployee = await payload.create({
      collection: 'businesses',
      data: {
        name: `Employee Created ${timestamp}`,
        slug: `employee-created-${timestamp}`,
        owner: vendorUser.id,
        googleReviewUrl: 'https://g.page/r/test',
        status: 'active',
        isVerified: true,
        savedReviews: [{ locale: 'en', review: 'Great experience!' }],
      } as any,
      user: employeeUser,
      overrideAccess: false,
    })

    expect(createdByEmployee.isVerified).toBe(false)
    expect(createdByEmployee.savedReviews?.length).toBe(1)

    // Employee can view and update any vendor's business (e.g. description & savedReviews), but cannot verify it
    const updatedByEmployee = await payload.update({
      collection: 'businesses',
      id: createdByEmployee.id,
      data: {
        description: 'Updated by employee',
        isVerified: true,
      } as any,
      user: employeeUser,
      overrideAccess: false,
    })

    expect(updatedByEmployee.description).toBe('Updated by employee')
    expect(updatedByEmployee.isVerified).toBe(false)

    // Admin verifies the business, then employee cannot revoke verification
    const verifiedByAdmin = await payload.update({
      collection: 'businesses',
      id: createdByEmployee.id,
      data: { isVerified: true },
      user: adminUser,
      overrideAccess: false,
    })
    expect(verifiedByAdmin.isVerified).toBe(true)

    const updateAfterVerify = await payload.update({
      collection: 'businesses',
      id: createdByEmployee.id,
      data: {
        description: 'Edited while verified',
        isVerified: false,
      } as any,
      user: employeeUser,
      overrideAccess: false,
    })
    expect(updateAfterVerify.description).toBe('Edited while verified')
    expect(updateAfterVerify.isVerified).toBe(true)

    // Employee can read & update globals like ContactSettings
    const updatedContact = await payload.updateGlobal({
      slug: 'contact-settings',
      data: { email: `support-${timestamp}@reviewnest.com` },
      user: employeeUser,
      overrideAccess: false,
    })
    expect(updatedContact.email).toBe(`support-${timestamp}@reviewnest.com`)

    // Employee can read users and update vendor status, but cannot escalate a user to admin
    const updatedVendor = await payload.update({
      collection: 'users',
      id: vendorUser.id,
      data: { name: 'Vendor Updated By Employee' },
      user: employeeUser,
      overrideAccess: false,
    })
    expect(updatedVendor.name).toBe('Vendor Updated By Employee')

    await expect(
      payload.update({
        collection: 'users',
        id: employeeUser.id,
        data: { role: 'admin' },
        user: employeeUser,
        overrideAccess: false,
      }),
    ).rejects.toThrow(/Only administrators can assign the admin role/i)
  })
})
