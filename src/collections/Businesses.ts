import { slugField, type CollectionConfig, type Where } from 'payload'
import { SUPPORTED_LANGUAGES } from '@/lib/languages'

export const Businesses: CollectionConfig = {
  slug: 'businesses',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'owner', 'status', 'isVerified', 'updatedAt'],
    group: 'Platform',
  },

  access: {
    read: ({ req }): Where | boolean => {
      if (req.user?.role === 'admin') return true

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
      if (req.user?.role === 'admin') return true

      if (!req.user) return false

      return {
        owner: {
          equals: req.user.id,
        },
      }
    },

    delete: ({ req }) => {
      if (req.user?.role === 'admin') return true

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
          if (!data?.owner || req.user.role !== 'admin') {
            data = {
              ...data,
              owner: req.user.id,
            }
          }
        }

        // Verification security: non-admins cannot set isVerified on create
        if (req.user && req.user.role !== 'admin') {
          if (operation === 'create') {
            data = {
              ...data,
              isVerified: false,
            }
          }
        }
        return data
      },
    ],
    beforeChange: [
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user) {
          if (!data?.owner || req.user.role !== 'admin') {
            data.owner = req.user.id
          }
        }

        // Verification security: non-admins cannot modify isVerified
        if (req.user && req.user.role !== 'admin') {
          if (operation === 'create') {
            data.isVerified = false
          } else if (operation === 'update') {
            delete data.isVerified
          }
        }
        return data
      },
    ],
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
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Restaurant', value: 'restaurant' },
        { label: 'Retail', value: 'retail' },
        { label: 'Professional Services', value: 'professional-services' },
        { label: 'Healthcare', value: 'healthcare' },
        { label: 'Education', value: 'education' },
        { label: 'Technology', value: 'technology' },
        { label: 'Other', value: 'other' },
      ],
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
        create: ({ req: { user } }) => user?.role === 'admin',
        update: ({ req: { user } }) => user?.role === 'admin',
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
          name: 'lastVisitedAt',
          type: 'date',
          admin: {
            readOnly: true,
          },
        },
      ],
    },
  ],

  timestamps: true,
}
