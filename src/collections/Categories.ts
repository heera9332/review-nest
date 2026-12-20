import { slugField, type CollectionConfig } from 'payload'
import { isStaffUser } from '@/lib/roles'

export const Categories: CollectionConfig = {
  slug: 'categories',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'order', 'updatedAt'],
    group: 'Platform',
  },

  access: {
    read: () => true,
    create: ({ req }) => isStaffUser(req.user),
    update: ({ req }) => isStaffUser(req.user),
    delete: ({ req }) => isStaffUser(req.user),
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    { ...slugField({ useAsSlug: 'name' }) },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Display sort order for categories in lists and dropdowns.',
      },
    },
  ],

  timestamps: true,
}
