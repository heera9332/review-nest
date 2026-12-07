import type { CollectionConfig, Where } from 'payload'
import { isStaffUser } from '@/lib/roles'

export const Reviews: CollectionConfig = {
  slug: 'reviews',

  admin: {
    useAsTitle: 'customerName',
    defaultColumns: ['business', 'rating', 'customerName', 'status', 'source', 'createdAt'],
    group: 'Platform',
  },

  access: {
    read: ({ req }): Where | boolean => {
      if (isStaffUser(req.user)) return true

      if (req.user) {
        return {
          'business.owner': {
            equals: req.user.id,
          },
        }
      }

      // Internal customer feedback is private and not publicly readable
      return false
    },

    create: () => true,

    update: ({ req }): Where | boolean => {
      if (isStaffUser(req.user)) return true

      if (!req.user) return false

      return {
        'business.owner': {
          equals: req.user.id,
        },
      }
    },

    delete: ({ req }): Where | boolean => {
      if (isStaffUser(req.user)) return true

      if (!req.user) return false

      return {
        'business.owner': {
          equals: req.user.id,
        },
      }
    },
  },

  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation === 'create' && data) {
          // Ensure valid rating range
          if (typeof data.rating === 'number') {
            data.rating = Math.min(5, Math.max(1, Math.round(data.rating)))
          }

          // Trim string inputs
          if (typeof data.feedback === 'string') {
            data.feedback = data.feedback.trim()
          }
          if (typeof data.customerName === 'string') {
            data.customerName = data.customerName.trim() || undefined
          }
          if (typeof data.customerEmail === 'string') {
            data.customerEmail = data.customerEmail.trim() || undefined
          }
          if (typeof data.customerPhone === 'string') {
            data.customerPhone = data.customerPhone.trim() || undefined
          }

          // For unauthenticated or non-staff creates, verify target business is active & verified (or owned by current user)
          if (!isStaffUser(req.user) && data.business) {
            const businessId =
              typeof data.business === 'object' && data.business !== null
                ? (data.business as { id: string }).id
                : data.business

            if (businessId) {
              const business = await req.payload.findByID({
                collection: 'businesses',
                id: String(businessId),
                depth: 0,
                overrideAccess: true,
                req,
              })

              if (!business) {
                throw new Error('Target business not found')
              }

              const ownerId =
                typeof business.owner === 'object' && business.owner !== null
                  ? (business.owner as { id: string }).id
                  : business.owner
              const isOwner = Boolean(req.user && String(ownerId) === String(req.user.id))

              if (!isOwner && (!business.isVerified || (business.status && business.status !== 'active'))) {
                throw new Error('Reviews can only be submitted for active, verified businesses')
              }
            }
          }
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && !isStaffUser(req.user)) {
          // Enforce initial 'new' status for public submissions
          data.status = 'new'
          delete data.ownerNotes
        }
        return data
      },
    ],
  },

  fields: [
    {
      name: 'business',
      type: 'relationship',
      relationTo: 'businesses',
      required: true,
      index: true,
    },
    {
      name: 'rating',
      type: 'number',
      required: true,
      min: 1,
      max: 5,
      index: true,
    },
    {
      name: 'feedback',
      type: 'textarea',
      required: true,
    },
    {
      name: 'customerName',
      type: 'text',
      label: 'Customer Name',
    },
    {
      name: 'customerEmail',
      type: 'email',
      label: 'Customer Email',
    },
    {
      name: 'customerPhone',
      type: 'text',
      label: 'Customer Phone',
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'web',
      options: [
        { label: 'Web', value: 'web' },
        { label: 'Embed', value: 'embed' },
        { label: 'QR Code', value: 'qr' },
      ],
    },
    {
      name: 'locale',
      type: 'text',
      defaultValue: 'en',
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      required: true,
      index: true,
      options: [
        { label: 'New', value: 'new' },
        { label: 'Reviewed', value: 'reviewed' },
        { label: 'Resolved', value: 'resolved' },
      ],
    },
    {
      name: 'ownerNotes',
      type: 'textarea',
      label: 'Internal Resolution Notes',
      admin: {
        description: 'Private notes from the business owner or administrator regarding this feedback.',
      },
    },
  ],

  timestamps: true,
}
