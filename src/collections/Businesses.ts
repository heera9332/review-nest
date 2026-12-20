import { slugField, type CollectionConfig, type Where } from 'payload'
import { SUPPORTED_LANGUAGES } from '@/lib/languages'
import {
  sendBusinessVerifiedEmail,
  sendAdminNewBusinessNotification,
  getBaseSiteUrl,
  getAdminNotificationConfig,
} from '@/lib/email'
import {
  revalidateBusinessAfterChange,
  revalidateBusinessAfterDelete,
} from '@/lib/revalidate'
import { canVerifyBusiness, isStaffUser } from '@/lib/roles'

export const Businesses: CollectionConfig = {
  slug: 'businesses',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'owner', 'status', 'isVerified', 'updatedAt'],
    group: 'Platform',
  },

  access: {
    read: ({ req }): Where | boolean => {
      if (isStaffUser(req.user)) return true

      if (req.user) {
        return {
          owner: {
            equals: req.user.id,
          },
        }
      }

      // Public / guest visitors can only view verified and active businesses
      return {
        and: [
          {
            status: {
              equals: 'active',
            },
          },
          {
            isVerified: {
              equals: true,
            },
          },
        ],
      }
    },

    create: ({ req }) => Boolean(req.user),

    update: ({ req }) => {
      if (isStaffUser(req.user)) return true

      if (!req.user) return false

      return {
        owner: {
          equals: req.user.id,
        },
      }
    },

    delete: ({ req }) => {
      if (isStaffUser(req.user)) return true

      if (!req.user) return false

      return {
        owner: {
          equals: req.user.id,
        },
      }
    },
  },

  hooks: {
    beforeValidate: [
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user) {
          if (!data?.owner || !isStaffUser(req.user)) {
            data = {
              ...data,
              owner: req.user.id,
            }
          }
        }

        // Verification security: only admins (not employees or vendors) can set/modify isVerified
        if (req.user && !canVerifyBusiness(req.user)) {
          if (operation === 'create') {
            data = {
              ...data,
              isVerified: false,
            }
          } else if (operation === 'update' && data && 'isVerified' in data) {
            const nextData = { ...data }
            delete nextData.isVerified
            data = nextData
          }
        }

        // savedReviews security: only staff (admin or employee) can set/modify savedReviews directly
        if (req.user && !isStaffUser(req.user)) {
          if (operation === 'create') {
            data = {
              ...data,
              savedReviews: [],
            }
          } else if (operation === 'update' && data && 'savedReviews' in data) {
            const nextData = { ...data }
            delete nextData.savedReviews
            data = nextData
          }
        }
        return data
      },
    ],
    beforeChange: [
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user) {
          if (!data?.owner || !isStaffUser(req.user)) {
            data.owner = req.user.id
          }
        }

        // Verification security: only admins (not employees or vendors) can set/modify isVerified
        if (req.user && !canVerifyBusiness(req.user)) {
          if (operation === 'create') {
            data.isVerified = false
          } else if (operation === 'update') {
            delete data.isVerified
          }
        }

        // savedReviews security: only staff (admin or employee) can set/modify savedReviews
        if (req.user && !isStaffUser(req.user)) {
          if (operation === 'create') {
            data.savedReviews = []
          } else if (operation === 'update') {
            delete data.savedReviews
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const siteUrl = getBaseSiteUrl()

        // 1. Send email to admin after a new business is added
        if (operation === 'create' && doc) {
          try {
            const { enabled, emails } = await getAdminNotificationConfig(req.payload, {
              event: 'newBusiness',
            })

            if (enabled) {
              let adminEmails = emails

              // If no global notification setting or env fallback found, query admin users as fallback
              if (adminEmails.length === 0) {
                try {
                  const admins = await req.payload.find({
                    collection: 'users',
                    where: {
                      role: { equals: 'admin' },
                    },
                    limit: 10,
                    req,
                  })
                  adminEmails = admins.docs
                    .map((a) => a.email)
                    .filter((e): e is string => Boolean(e))
                } catch {
                  // ignore
                }
              }

              let ownerName: string | undefined = undefined
              let ownerEmail: string | undefined = undefined
              if (doc.owner) {
                if (typeof doc.owner === 'object' && 'email' in doc.owner) {
                  ownerEmail = doc.owner.email as string
                  ownerName = (doc.owner.name as string) || undefined
                } else if (typeof doc.owner === 'string') {
                  try {
                    const ownerDoc = await req.payload.findByID({
                      collection: 'users',
                      id: doc.owner,
                      req,
                    })
                    if (ownerDoc) {
                      ownerEmail = ownerDoc.email
                      ownerName = ownerDoc.name || undefined
                    }
                  } catch {
                    // ignore
                  }
                }
              }

              if (adminEmails.length > 0) {
                let categoryName: string | undefined
                if (doc.category) {
                  if (typeof doc.category === 'object' && 'name' in doc.category) {
                    categoryName = (doc.category.name as string) || undefined
                  } else if (typeof doc.category === 'string') {
                    try {
                      const categoryDoc = await req.payload.findByID({
                        collection: 'categories',
                        id: doc.category,
                        depth: 0,
                        overrideAccess: true,
                        req,
                      })
                      categoryName = categoryDoc?.name || undefined
                    } catch {
                      categoryName = doc.category
                    }
                  }
                }

                try {
                  await sendAdminNewBusinessNotification({
                    adminEmails,
                    businessName: doc.name,
                    businessSlug: doc.slug,
                    businessId: String(doc.id),
                    category: categoryName,
                    contactEmail: doc.email,
                    contactPhone: doc.phone,
                    website: doc.website,
                    googleReviewUrl: doc.googleReviewUrl,
                    ownerEmail,
                    ownerName,
                    siteUrl,
                  })
                } catch (err) {
                  req.payload?.logger?.error?.(
                    `[Admin Notification] Failed to send new business email: ${err}`,
                  )
                }
              }
            }
          } catch (err) {
            req.payload?.logger?.error?.(
              `[Admin Notification] Error preparing admin email: ${err}`,
            )
          }
        }

        // 2. Send email to owner after business is verified by admin
        if (operation === 'update' && doc && !previousDoc?.isVerified && doc.isVerified) {
          try {
            let ownerEmail: string | undefined = undefined
            let ownerName: string | undefined = undefined

            if (doc.owner) {
              if (typeof doc.owner === 'object' && 'email' in doc.owner) {
                ownerEmail = doc.owner.email as string
                ownerName = (doc.owner.name as string) || undefined
              } else if (typeof doc.owner === 'string') {
                try {
                  const ownerDoc = await req.payload.findByID({
                    collection: 'users',
                    id: doc.owner,
                    req,
                  })
                  if (ownerDoc) {
                    ownerEmail = ownerDoc.email
                    ownerName = ownerDoc.name || undefined
                  }
                } catch {
                  // ignore
                }
              }
            }

            const recipientEmail = ownerEmail || doc.email
            if (recipientEmail) {
              try {
                await sendBusinessVerifiedEmail({
                  to: recipientEmail,
                  businessName: doc.name,
                  businessSlug: doc.slug,
                  ownerName,
                  siteUrl,
                })
              } catch (err) {
                req.payload?.logger?.error?.(
                  `[Business Verified] Failed to send verification email to ${recipientEmail}: ${err}`,
                )
              }
            }
          } catch (err) {
            req.payload?.logger?.error?.(
              `[Business Verified] Error preparing verified email: ${err}`,
            )
          }
        }
      },
      revalidateBusinessAfterChange,
    ],
    afterDelete: [revalidateBusinessAfterDelete],
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      index: true,
    },
    { ...slugField({ useAsSlug: 'name' }) },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: {
        update: ({ req }) => isStaffUser(req.user),
      },
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      index: true,
    },
    {
      name: 'email',
      type: 'email',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'website',
      type: 'text',
    },
    {
      name: 'address',
      type: 'group',
      fields: [
        { name: 'street', type: 'text' },
        { name: 'city', type: 'text' },
        { name: 'state', type: 'text' },
        { name: 'postalCode', type: 'text' },
        { name: 'country', type: 'text' },
      ],
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'banner',
      type: 'upload',
      relationTo: 'media',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'googleReviewUrl',
      label: 'Google Review URL (google place id)',
      type: 'text',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
        { label: 'Suspended', value: 'suspended' },
      ],
    },
    {
      name: 'isVerified',
      type: 'checkbox',
      label: 'Verified Business',
      defaultValue: false,
      access: {
        create: ({ req: { user } }) => canVerifyBusiness(user),
        update: ({ req: { user } }) => canVerifyBusiness(user),
      },
      admin: {
        position: 'sidebar',
        description:
          'Only administrators can verify businesses. Only verified businesses are displayed on public pages.',
      },
    },
    {
      name: 'settings',
      type: 'group',
      fields: [
        {
          name: 'primaryColor',
          type: 'text',
          defaultValue: '#1a73e8',
        },
        {
          name: 'showRatingStars',
          type: 'checkbox',
          defaultValue: true,
        },
        {
          name: 'showDescription',
          type: 'checkbox',
          defaultValue: true,
        },
      ],
    },
    {
      name: 'savedReviews',
      type: 'array',
      fields: [
        {
          name: 'locale',
          type: 'select',
          required: true,
          defaultValue: 'en',
          options: SUPPORTED_LANGUAGES.map((l) => ({
            label: l.nativeName ? `${l.label} (${l.nativeName})` : l.label,
            value: l.code,
          })),
        },
        {
          name: 'review',
          type: 'textarea',
          required: true,
        },
      ],
      defaultValue: [
        {
          locale: 'en',
          review:
            'Finding a suitable digital service provider depends on your goals and requirements. VIP Digital Hub is worth exploring for website development, creative design and digital marketing solutions.',
        },
      ],
    },
    {
      name: 'stats',
      type: 'group',
      admin: {
        position: 'sidebar',
      },
      fields: [
        {
          name: 'views',
          type: 'number',
          defaultValue: 0,
          admin: {
            readOnly: true,
          },
        },
        {
          name: 'googleClicks',
          type: 'number',
          defaultValue: 0,
          admin: {
            readOnly: true,
          },
        },
        {
          name: 'qrScans',
          type: 'number',
          defaultValue: 0,
          admin: {
            readOnly: true,
          },
        },
        {
          name: 'internalReviews',
          type: 'number',
          defaultValue: 0,
          admin: {
            readOnly: true,
          },
        },
        {
          name: 'lastVisitedAt',
          type: 'date',
          admin: {
            readOnly: true,
          },
        },
      ],
    },
    {
      name: 'reviews',
      type: 'join',
      collection: 'reviews',
      on: 'business',
      admin: {
        allowCreate: false,
        defaultColumns: ['rating', 'customerName', 'feedback', 'status', 'createdAt'],
      },
    },
  ],

  timestamps: true,
}
