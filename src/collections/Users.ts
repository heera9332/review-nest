import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',

  admin: {
    useAsTitle: 'email',
  },

  auth: true,

  access: {
    // Anyone can register (sign up)
    create: () => true,

    // Users can read themselves, admins can read all
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'admin') return true
      return { id: { equals: user.id } }
    },

    // Users can update their own profile, admins can update any
    update: ({ req: { user }, id }) => {
      if (!user) return false
      if (user.role === 'admin') return true
      if (id) return user.id === id
      return { id: { equals: user.id } }
    },

    // Only admins can delete users
    delete: ({ req: { user } }) => user?.role === 'admin',

    // Only admins can access Payload admin UI
    admin: ({ req: { user } }) => user?.role === 'admin',
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Full Name',
    },
    {
      name: 'role',
      type: 'select',
      options: [
        {
          label: 'Admin',
          value: 'admin',
        },
        {
          label: 'User',
          value: 'subscriber',
        },
        {
          label: 'Vendor',
          value: 'vendor',
        },
      ],
      defaultValue: 'subscriber',
      required: true,
      saveToJWT: true,
      access: {
        update: ({ req: { user } }) => user?.role === 'admin',
      },
    },

    /* ---------------------------
     * Account Status
     * --------------------------- */
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Blocked', value: 'blocked' },
        { label: 'Pending', value: 'pending' },
      ],
      access: {
        update: ({ req: { user } }) => user?.role === 'admin',
      },
    },
  ],
}

