import type { GlobalConfig } from 'payload'
import { isStaffUser } from '@/lib/roles'

export const NotificationSettings: GlobalConfig = {
  slug: 'notification-settings',
  label: 'Notification Settings',
  admin: {
    group: 'Settings',
    description: 'Configure administrative notification recipients and email delivery preferences.',
  },
  access: {
    // Admins and employees can view and modify notification settings in the admin panel
    read: ({ req: { user } }) => isStaffUser(user),
    update: ({ req: { user } }) => isStaffUser(user),
  },
  fields: [
    {
      name: 'adminEmail',
      type: 'email',
      label: 'Admin Notification Email',
      admin: {
        placeholder: 'admin@reviewnest.com',
        description:
          'Primary email address where administrative notifications (e.g. new business registrations, new vendor signups) will be sent.',
      },
    },
    {
      name: 'additionalAdminEmails',
      type: 'array',
      label: 'Additional Admin Notification Emails',
      admin: {
        description: 'Optional additional email addresses to receive administrative notifications.',
      },
      fields: [
        {
          name: 'email',
          type: 'email',
          label: 'Email Address',
          required: true,
        },
      ],
    },
    {
      name: 'notifyOnNewBusiness',
      type: 'checkbox',
      label: 'Notify on New Business Registration',
      defaultValue: true,
      admin: {
        description: 'Send an email notification to admin when a new business is registered.',
      },
    },
    {
      name: 'notifyOnNewVendor',
      type: 'checkbox',
      label: 'Notify on New Vendor User',
      defaultValue: true,
      admin: {
        description: 'Send an email notification to admin when a new vendor user is registered.',
      },
    },
  ],
}
