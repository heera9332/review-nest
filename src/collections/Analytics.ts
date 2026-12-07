import type { CollectionConfig } from 'payload'
import { isStaffUser } from '@/lib/roles'

export const Analytics: CollectionConfig = {
  slug: 'analytics',

  admin: {
    useAsTitle: 'event',
    defaultColumns: ['event', 'business', 'rating', 'source', 'createdAt'],
    group: 'Platform',
  },

  access: {
    read: ({ req }) => {
      if (isStaffUser(req.user)) return true
      if (req.user) {
        return {
          'business.owner': {
            equals: req.user.id,
          },
        }
      }
      return false
    },
    create: () => true,
    update: () => false,
    delete: ({ req }) => isStaffUser(req.user),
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
      name: 'event',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Page View', value: 'view' },
        { label: 'Google Redirect', value: 'google_click' },
        { label: 'QR Scan', value: 'qr_scan' },
        { label: 'Star Rating', value: 'rating' },
        { label: 'Internal Feedback', value: 'internal_feedback' },
      ],
    },
    {
      name: 'rating',
      type: 'number',
    },
    {
      name: 'source',
      type: 'text',
      defaultValue: 'web',
    },
    {
      name: 'locale',
      type: 'text',
    },
    {
      name: 'userAgent',
      type: 'text',
    },
    {
      name: 'referrer',
      type: 'text',
    },
  ],

  timestamps: true,
}
