import type { GlobalConfig } from 'payload'
import { revalidateContactAfterChange } from '@/lib/revalidate'
import { isStaffUser } from '@/lib/roles'

export const ContactSettings: GlobalConfig = {
  slug: 'contact-settings',
  label: 'Contact Settings',
  admin: {
    group: 'Settings',
    description: 'Manage website-wide contact information, WhatsApp, email, and office address.',
  },
  access: {
    // Anyone can read contact information for display on the website
    read: () => true,
    // Only administrators and employees can update contact settings
    update: ({ req: { user } }) => isStaffUser(user),
  },
  hooks: {
    afterChange: [revalidateContactAfterChange],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contact Channels',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'email',
                  type: 'email',
                  label: 'General / Support Email',
                  admin: {
                    placeholder: 'support@reviewnest.com',
                    width: '50%',
                  },
                },
                {
                  name: 'phone',
                  type: 'text',
                  label: 'Contact / Phone Number',
                  admin: {
                    placeholder: '+1 (555) 234-5678',
                    width: '50%',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'whatsapp',
                  type: 'text',
                  label: 'WhatsApp Number or wa.me Link',
                  admin: {
                    placeholder: '+15552345678 or https://wa.me/15552345678',
                    description:
                      'Provide either international phone format (e.g. +1555...) or a direct wa.me link.',
                    width: '50%',
                  },
                },
                {
                  name: 'supportHours',
                  type: 'text',
                  label: 'Support & Business Hours',
                  admin: {
                    placeholder: 'Mon - Fri: 9:00 AM - 6:00 PM EST',
                    width: '50%',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Physical Address',
          fields: [
            {
              name: 'address',
              type: 'group',
              label: 'Office / Mailing Address',
              fields: [
                {
                  name: 'formatted',
                  type: 'textarea',
                  label: 'Full Formatted Address',
                  admin: {
                    placeholder:
                      '123 Business Avenue, Suite 400\nSan Francisco, CA 94107\nUnited States',
                    description:
                      'Full multi-line address as it should appear in the footer or contact card.',
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'street',
                      type: 'text',
                      label: 'Street Address',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'city',
                      type: 'text',
                      label: 'City',
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'state',
                      type: 'text',
                      label: 'State / Province',
                      admin: { width: '33.3%' },
                    },
                    {
                      name: 'postalCode',
                      type: 'text',
                      label: 'Postal / ZIP Code',
                      admin: { width: '33.3%' },
                    },
                    {
                      name: 'country',
                      type: 'text',
                      label: 'Country',
                      admin: { width: '33.4%' },
                    },
                  ],
                },
                {
                  name: 'googleMapsUrl',
                  type: 'text',
                  label: 'Google Maps Link',
                  admin: {
                    placeholder: 'https://maps.google.com/?q=...',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Social Profiles',
          fields: [
            {
              name: 'socialLinks',
              type: 'group',
              label: 'Social Media Accounts',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'twitter',
                      type: 'text',
                      label: 'X (Twitter) URL',
                      admin: { placeholder: 'https://x.com/reviewnest', width: '50%' },
                    },
                    {
                      name: 'linkedin',
                      type: 'text',
                      label: 'LinkedIn URL',
                      admin: {
                        placeholder: 'https://linkedin.com/company/reviewnest',
                        width: '50%',
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'instagram',
                      type: 'text',
                      label: 'Instagram URL',
                      admin: { placeholder: 'https://instagram.com/reviewnest', width: '50%' },
                    },
                    {
                      name: 'facebook',
                      type: 'text',
                      label: 'Facebook URL',
                      admin: { placeholder: 'https://facebook.com/reviewnest', width: '50%' },
                    },
                  ],
                },
                {
                  name: 'youtube',
                  type: 'text',
                  label: 'YouTube Channel URL',
                  admin: { placeholder: 'https://youtube.com/@reviewnest' },
                },
              ],
            },
          ],
        },

        // allowed whatsapp number for order inquiries
        {
          label: 'WhatsApp Order Settings',

          fields: [
            {
              name: 'whatsappOrderNumber',
              type: 'array',
              fields: [
                {
                  name: 'number',
                  type: 'text',
                  label: 'WhatsApp Number',
                  admin: {
                    placeholder: '+15552345678 or https://wa.me/15552345678',
                    description:
                      'Provide either international phone format (e.g. +1555...) or a direct wa.me link.',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
