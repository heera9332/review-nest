import { slugField, type CollectionConfig, type Where } from 'payload'

export const Businesses: CollectionConfig = {
  slug: 'businesses',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'owner', 'status', 'updatedAt'],
    group: 'Platform',
  },

  access: {
    read: ({ req }) => {
      if (req.user?.role === 'admin') return true

      if (req.user) {
        const query: Where = {
          or: [
            {
              owner: {
                equals: req.user.id,
              },
            },
            {
              status: {
                equals: 'active',
              },
            },
          ],
        }
        return query
      }

      return {
        status: {
          equals: 'active',
        },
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
            return {
              ...data,
              owner: req.user.id,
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
      name: 'isVarified',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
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
          options: [
            {
              label: 'English',
              value: 'en',
            },
            {
              label: 'Hindi',
              value: 'hi',
            },
          ],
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
