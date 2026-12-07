import type { CollectionConfig } from 'payload'
import {
  sendWelcomeEmail,
  sendAdminNewUserEmail,
  getAdminNotificationConfig,
} from '@/lib/email'
import { isAdminUser, isStaffUser } from '@/lib/roles'

export const Users: CollectionConfig = {
  slug: 'users',

  admin: {
    useAsTitle: 'email',
  },

  auth: {
    forgotPassword: {
      generateEmailHTML: (args) => {
        const token = args?.token
        const user = args?.user
        const siteUrl = (
          process.env.SITE_URL ||
          process.env.NEXT_PUBLIC_SERVER_URL ||
          'http://localhost:3000'
        ).replace(/\/+$/, '')
        const resetPasswordURL = `${siteUrl}/reset-password?token=${token || ''}`
        const userName =
          user && typeof user === 'object' && 'name' in user && user.name
            ? ` ${user.name}`
            : ''

        return `
          <!doctype html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Reset your password</title>
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 24px; color: #111827;">
              <table width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);">
                      <tr>
                        <td style="padding: 28px 32px 20px 32px; background: #4f46e5; text-align: center;">
                          <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">ReviewNest</h1>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 32px;">
                          <h2 style="margin-top: 0; margin-bottom: 16px; font-size: 18px; font-weight: 600; color: #111827;">Reset your password</h2>
                          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                            Hello${userName},
                          </p>
                          <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                            We received a request to reset your password for your ReviewNest account. Click the button below to choose a new password:
                          </p>
                          <table border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0;">
                            <tr>
                              <td align="center" style="border-radius: 8px; background-color: #4f46e5;">
                                <a href="${resetPasswordURL}" target="_blank" style="font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; display: inline-block;">
                                  Reset Password
                                </a>
                              </td>
                            </tr>
                          </table>
                          <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 20px; color: #6b7280;">
                            If the button above does not work, copy and paste this link into your browser:
                          </p>
                          <p style="margin: 0 0 24px 0; font-size: 13px; line-height: 20px; word-break: break-all;">
                            <a href="${resetPasswordURL}" style="color: #4f46e5; text-decoration: underline;">${resetPasswordURL}</a>
                          </p>
                          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
                          <p style="margin: 0; font-size: 12px; line-height: 18px; color: #9ca3af;">
                            If you did not request this password reset, you can safely ignore this email. Your password will remain unchanged.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
          </html>
        `
      },
      generateEmailSubject: () => 'Reset your ReviewNest password',
    },
  },

  hooks: {
    beforeValidate: [
      ({ req, data, operation, originalDoc }) => {
        if (req.user && !isAdminUser(req.user) && data) {
          if (data.role === 'admin') {
            throw new Error('Only administrators can assign the admin role')
          }
          if (
            operation === 'update' &&
            originalDoc?.role === 'admin' &&
            'role' in data &&
            data.role !== 'admin'
          ) {
            throw new Error('Only administrators can modify an administrator role')
          }
        }
        return data
      },
    ],
    beforeChange: [
      ({ req, data, operation }) => {
        if (operation === 'create') {
          if (!data.role) {
            data.role = 'vendor'
          }
          if (data?.password) {
            req.context = req.context || {}
            req.context.rawSignupPassword = data.password
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, req, operation }) => {
        if (operation === 'create' && doc?.email) {
          const rawPassword = (req.context?.rawSignupPassword as string) || ''
          const userName =
            doc.name ||
            ((doc as Record<string, unknown>).displayName as string) ||
            doc.email.split('@')[0]

          // Send welcome email with password to the new user
          try {
            await sendWelcomeEmail({
              email: doc.email,
              name: userName,
              password: rawPassword,
            })
          } catch (err) {
            req.payload?.logger?.error?.(
              `[Welcome Email] Failed to send welcome email to ${doc.email}: ${err}`,
            )
          }

          // Notify administrators on their configured notification email (sequentially after welcome email)
          try {
            const { enabled, emails: adminEmails } = await getAdminNotificationConfig(
              req.payload,
              { event: 'newVendor' },
            )
            if (enabled && adminEmails.length > 0) {
              await sendAdminNewUserEmail({
                adminEmails,
                userName,
                userEmail: doc.email,
                userRole: doc.role || 'vendor',
                userId: String(doc.id),
              })
            }
          } catch (err) {
            req.payload?.logger?.error?.(
              `[Admin Notification] Failed to notify admin of new user: ${err}`,
            )
          }
        }
      },
    ],
  },

  access: {
    // Anyone can register (sign up)
    create: () => true,

    // Users can read themselves, admins and employees can read all
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isStaffUser(user)) return true
      return { id: { equals: user.id } }
    },

    // Users can update their own profile, admins and employees can update any
    update: ({ req: { user }, id }) => {
      if (!user) return false
      if (isStaffUser(user)) return true
      if (id) return user.id === id
      return { id: { equals: user.id } }
    },

    // Admins and employees can delete users
    delete: ({ req: { user } }) => isStaffUser(user),

    // Admins and employees can access Payload admin UI
    admin: ({ req: { user } }) => isStaffUser(user),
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
          label: 'Employee',
          value: 'employee',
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
      defaultValue: 'vendor',
      required: true,
      saveToJWT: true,
      access: {
        update: ({ req: { user } }) => isStaffUser(user),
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
        update: ({ req: { user } }) => isStaffUser(user),
      },
    },
  ],
}

