import type { CollectionConfig } from 'payload'
import { isStaffUser } from '@/lib/roles'

export const ReviewImports: CollectionConfig = {
  slug: 'review-imports',

  admin: {
    useAsTitle: 'id',
    defaultColumns: ['business', 'vendor', 'format', 'importedCount', 'failedCount', 'createdAt'],
    group: 'Platform',
  },

  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isStaffUser(user)) return true
      return {
        vendor: { equals: user.id },
      }
    },
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => isStaffUser(user),
    delete: ({ req: { user } }) => {
      if (!user) return false
      if (isStaffUser(user)) return true
      return {
        vendor: { equals: user.id },
      }
    },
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
      name: 'vendor',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'format',
      type: 'select',
      options: [
        { label: 'JSON', value: 'json' },
        { label: 'CSV', value: 'csv' },
      ],
      required: true,
    },
    {
      name: 'totalSubmitted',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'importedCount',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'failedCount',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'duplicateCount',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'failedRecords',
      type: 'array',
      fields: [
        { name: 'row', type: 'number' },
        { name: 'locale', type: 'text' },
        { name: 'review', type: 'textarea' },
        { name: 'reason', type: 'text' },
      ],
    },
  ],

  timestamps: true,
}
