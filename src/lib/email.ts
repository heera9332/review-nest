import nodemailer, { type Transporter } from 'nodemailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'
import type { Payload } from 'payload'

export interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  auth?: {
    user: string
    pass: string
  }
  fromAddress: string
  fromName: string
}

/**
 * Reads and normalizes SMTP configuration from environment variables.
 * Supports MAIL_* (user provided) and SMTP_* naming conventions.
 */
export function getSmtpConfig(): SmtpConfig {
  const host = process.env.MAIL_HOST || process.env.SMTP_HOST || ''
  const port = Number(process.env.MAIL_PORT || process.env.SMTP_PORT || 465)
  const encryption = (process.env.MAIL_ENCRYPTION || '').toLowerCase()
  const secure =
    encryption === 'ssl' ||
    port === 465 ||
    process.env.SMTP_SECURE === 'true'

  const user =
    process.env.MAIL_USERNAME ||
    process.env.MAIL_USER ||
    process.env.SMTP_USER ||
    process.env.SMTP_USERNAME ||
    ''

  const pass =
    process.env.MAIL_PASSWORD ||
    process.env.MAIL_PASS ||
    process.env.SMTP_PASS ||
    process.env.SMTP_PASSWORD ||
    ''

  const fromAddress =
    process.env.MAIL_FROM_ADDRESS ||
    process.env.SMTP_FROM_ADDRESS ||
    user ||
    'reviewnest@vipdigitalhub.com'

  const fromName =
    process.env.MAIL_FROM_NAME ||
    process.env.SMTP_FROM_NAME ||
    'Reviewnest'

  return {
    host,
    port,
    secure,
    ...(user && pass ? { auth: { user, pass } } : {}),
    fromAddress,
    fromName,
  }
}

/**
 * Retrieves the base site URL for links in email templates.
 */
export function getBaseSiteUrl(): string {
  return (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '')
}

let cachedTransporter: Transporter | null = null
let cachedTransporterKey: string | null = null

/**
 * Returns a nodemailer transporter instance configured with current SMTP settings.
 */
export function getMailTransporter(): Transporter | null {
  const config = getSmtpConfig()

  if (!config.host) {
    return null
  }

  const key = `${config.host}:${config.port}:${config.secure}:${config.auth?.user || ''}`
  if (!cachedTransporter || cachedTransporterKey !== key) {
    const transportOptions: SMTPTransport.Options = {
      host: config.host,
      port: config.port,
      secure: config.secure,
      ...(config.auth ? { auth: config.auth } : {}),
    }

    cachedTransporter = nodemailer.createTransport(transportOptions)
    cachedTransporterKey = key
  }

  return cachedTransporter
}

export interface SendMailOptions {
  to: string | string[]
  subject: string
  html?: string
  text?: string
  from?: string
  replyTo?: string
}

const TRANSIENT_SMTP_ERROR_CODES = new Set(['ECONNECTION', 'ECONNRESET', 'ETIMEDOUT', 'ESOCKET'])

/**
 * Sends an email using the configured SMTP transporter, retrying once on transient socket errors.
 */
export async function sendEmail(options: SendMailOptions) {
  const transporter = getMailTransporter()
  const config = getSmtpConfig()

  if (!transporter) {
    throw new Error('SMTP host is not configured. Please set MAIL_HOST or SMTP_HOST in .env')
  }

  const from = options.from || `"${config.fromName}" <${config.fromAddress}>`
  const mailPayload = {
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
    replyTo: options.replyTo,
  }

  // Avoid sending real SMTP emails to dummy addresses during Vitest runs unless spied/mocked or opted-in
  const isMockedSendMail =
    typeof (transporter.sendMail as unknown as { mock?: unknown }).mock === 'object'
  if (process.env.VITEST === 'true' && !isMockedSendMail && process.env.VITEST_LIVE_EMAIL !== 'true') {
    const recipients = Array.isArray(options.to) ? options.to : [options.to]
    return {
      accepted: recipients,
      rejected: [],
      envelope: { from: config.fromAddress, to: recipients },
      messageId: 'vitest-unmocked-noop',
      response: '250 OK (vitest unmocked no-op)',
    } as unknown as SMTPTransport.SentMessageInfo
  }

  try {
    return await transporter.sendMail(mailPayload)
  } catch (err: unknown) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : ''
    if (TRANSIENT_SMTP_ERROR_CODES.has(code)) {
      cachedTransporter = null
      cachedTransporterKey = null
      const retryTransporter = getMailTransporter()
      if (retryTransporter) {
        return retryTransporter.sendMail(mailPayload)
      }
    }
    throw err
  }
}

/**
 * Verifies the SMTP connection.
 */
export async function verifySmtpConnection(): Promise<boolean> {
  const transporter = getMailTransporter()
  if (!transporter) {
    throw new Error('SMTP is not configured')
  }
  return transporter.verify()
}

/* ==========================================================================
 * 1. Welcome Email (after signup)
 * ========================================================================== */

export interface WelcomeEmailParams {
  email: string
  name?: string
  password?: string
  authMethod?: 'password' | 'google'
  siteUrl?: string
}

/**
 * Sends a welcome email containing site URL, login URL, and sign-in details.
 */
export async function sendWelcomeEmail({
  email,
  name,
  password,
  authMethod = 'password',
  siteUrl = getBaseSiteUrl(),
}: WelcomeEmailParams) {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '')
  const loginUrl = `${cleanSiteUrl}/login`
  const forgotPasswordUrl = `${cleanSiteUrl}/forgot-password`
  const displayName = name || email.split('@')[0]
  const isGoogleSignup = authMethod === 'google'
  const subject = isGoogleSignup
    ? 'Welcome to ReviewNest — Your Account Is Ready'
    : 'Welcome to ReviewNest — Your Account Credentials'

  const credentialRowHtml = isGoogleSignup
    ? `<tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Sign-in Method:</td>
                          <td style="padding: 4px 0; font-weight: 600; color: #0f172a;">Google Account</td>
                        </tr>`
    : `<tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Password:</td>
                          <td style="padding: 4px 0; font-family: monospace; font-size: 14px; color: #0f172a;">${password || '••••••••'}</td>
                        </tr>`

  const footerNoteHtml = isGoogleSignup
    ? `You signed up with your Google account. Want to sign in with a password too? Use <a href="${forgotPasswordUrl}" style="color: #4f46e5; text-decoration: underline;">Forgot Password</a> to set one anytime.`
    : `Please keep this email safe for your records. You can update your password at any time from your account settings.`

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to ReviewNest</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 24px; color: #111827;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 28px 32px 20px 32px; background: #4f46e5; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">ReviewNest</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 32px;">
                    <h2 style="margin-top: 0; margin-bottom: 12px; font-size: 20px; font-weight: 600; color: #111827;">Welcome to ReviewNest, ${displayName}!</h2>
                    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                      Thank you for creating an account with ReviewNest. You are now ready to set up your business profile, generate custom QR codes, and collect 5-star Google reviews.
                    </p>

                    <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 24px 0; border: 1px solid #e2e8f0;">
                      <h3 style="margin-top: 0; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: #0f172a;">Your Account Information</h3>
                      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="font-size: 13px; line-height: 24px; color: #334155;">
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; width: 140px; color: #64748b;">Website URL:</td>
                          <td style="padding: 4px 0;"><a href="${cleanSiteUrl}" style="color: #4f46e5; text-decoration: underline;">${cleanSiteUrl}</a></td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Login Page:</td>
                          <td style="padding: 4px 0;"><a href="${loginUrl}" style="color: #4f46e5; text-decoration: underline;">${loginUrl}</a></td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Username / Email:</td>
                          <td style="padding: 4px 0; font-weight: 600; color: #0f172a;">${email}</td>
                        </tr>
                        ${credentialRowHtml}
                      </table>
                    </div>

                    <table border="0" cellspacing="0" cellpadding="0" style="margin: 28px 0;">
                      <tr>
                        <td align="center" style="border-radius: 8px; background-color: #4f46e5;">
                          <a href="${loginUrl}" target="_blank" style="font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; display: inline-block;">
                            Log in to ReviewNest
                          </a>
                        </td>
                      </tr>
                    </table>

                    <p style="margin: 0 0 16px 0; font-size: 13px; line-height: 20px; color: #6b7280;">
                      ${footerNoteHtml}
                    </p>

                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
                    <p style="margin: 0; font-size: 12px; line-height: 18px; color: #9ca3af;">
                      Need assistance? Visit <a href="${cleanSiteUrl}" style="color: #9ca3af; text-decoration: underline;">${cleanSiteUrl}</a> or reply to this email.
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

  const text = isGoogleSignup
    ? `
Welcome to ReviewNest, ${displayName}!

Your account has been created successfully using Google Sign-In.

Website URL: ${cleanSiteUrl}
Login Page: ${loginUrl}
Username / Email: ${email}
Sign-in Method: Google Account

Want to set a password for email sign-in too? Visit ${forgotPasswordUrl}

Log in to your account: ${loginUrl}

If you have any questions, reach out to us at ${cleanSiteUrl}.
  `.trim()
    : `
Welcome to ReviewNest, ${displayName}!

Your account has been created successfully.

Website URL: ${cleanSiteUrl}
Login Page: ${loginUrl}
Username / Email: ${email}
Password: ${password || '••••••••'}

Log in to your account: ${loginUrl}

If you have any questions, reach out to us at ${cleanSiteUrl}.
  `.trim()

  return sendEmail({
    to: email,
    subject,
    html,
    text,
  })
}

/* ==========================================================================
 * 2. Business Verified Email (after admin verification)
 * ========================================================================== */

export interface BusinessVerifiedEmailParams {
  to: string
  businessName: string
  businessSlug: string
  ownerName?: string
  siteUrl?: string
}

/**
 * Sends an email notifying the owner that their business has been verified by admin.
 */
export async function sendBusinessVerifiedEmail({
  to,
  businessName,
  businessSlug,
  ownerName,
  siteUrl = getBaseSiteUrl(),
}: BusinessVerifiedEmailParams) {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '')
  const publicPageUrl = `${cleanSiteUrl}/${businessSlug}`
  const dashboardUrl = `${cleanSiteUrl}/dashboard/businesses`
  const greetingName = ownerName || to.split('@')[0]
  const subject = `Congratulations! "${businessName}" is now verified on ReviewNest`

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Business Verified</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 24px; color: #111827;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 28px 32px 20px 32px; background: #059669; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">ReviewNest</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 32px;">
                    <div style="display: inline-block; background-color: #d1fae5; color: #065f46; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">
                      ✓ Verified Business
                    </div>
                    <h2 style="margin-top: 0; margin-bottom: 12px; font-size: 20px; font-weight: 600; color: #111827;">Your Business Has Been Verified!</h2>
                    <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                      Hello ${greetingName},
                    </p>
                    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                      Great news! The ReviewNest team has reviewed and verified <strong>${businessName}</strong>. Your public review page is now live and active.
                    </p>

                    <div style="background-color: #f0fdf4; border-radius: 8px; padding: 18px; margin: 20px 0; border: 1px solid #bbf7d0;">
                      <h3 style="margin-top: 0; margin-bottom: 8px; font-size: 14px; font-weight: 600; color: #166534;">What's next?</h3>
                      <ul style="margin: 0; padding-left: 20px; font-size: 13px; line-height: 20px; color: #15803d;">
                        <li>Your review page is publicly visible to all customers.</li>
                        <li>You can now download and print your branded QR code.</li>
                        <li>Share your review link directly via WhatsApp, SMS, or email.</li>
                      </ul>
                    </div>

                    <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #374151;">Your Live Public Review Page:</p>
                    <p style="margin: 0 0 24px 0; font-size: 13px; word-break: break-all;">
                      <a href="${publicPageUrl}" style="color: #059669; text-decoration: underline; font-weight: 600;">${publicPageUrl}</a>
                    </p>

                    <table border="0" cellspacing="0" cellpadding="0" style="margin: 28px 0;">
                      <tr>
                        <td align="center" style="border-radius: 8px; background-color: #059669;">
                          <a href="${publicPageUrl}" target="_blank" style="font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; display: inline-block;">
                            View Public Review Page
                          </a>
                        </td>
                      </tr>
                    </table>

                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
                    <p style="margin: 0; font-size: 12px; line-height: 18px; color: #9ca3af;">
                      Manage your profile and reviews at <a href="${dashboardUrl}" style="color: #4b5563; text-decoration: underline;">ReviewNest Dashboard</a>.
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

  const text = `
Congratulations! "${businessName}" is now verified on ReviewNest.

Hello ${greetingName},

Your business has been officially verified by our team. Your public review page is now live at:
${publicPageUrl}

Access your dashboard to manage settings and download QR codes:
${dashboardUrl}
  `.trim()

  return sendEmail({
    to,
    subject,
    html,
    text,
  })
}

/* ==========================================================================
 * 3. Admin Notification Email (after new business added)
 * ========================================================================== */

export interface AdminNewBusinessEmailParams {
  adminEmails: string | string[]
  businessName: string
  businessSlug: string
  businessId: string
  category?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  website?: string | null
  googleReviewUrl?: string | null
  ownerEmail?: string | null
  ownerName?: string | null
  siteUrl?: string
}

/**
 * Sends a notification email to administrators when a new business is registered.
 */
export async function sendAdminNewBusinessNotification({
  adminEmails,
  businessName,
  businessSlug,
  businessId,
  category,
  contactEmail,
  contactPhone,
  website,
  googleReviewUrl,
  ownerEmail,
  ownerName,
  siteUrl = getBaseSiteUrl(),
}: AdminNewBusinessEmailParams) {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '')
  const adminPanelUrl = `${cleanSiteUrl}/admin/collections/businesses/${businessId}`
  const publicPreviewUrl = `${cleanSiteUrl}/${businessSlug}`
  const subject = `[New Business Added] "${businessName}" waiting for review`

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Business Registered</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 24px; color: #111827;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 24px 32px 18px 32px; background: #1e293b; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">ReviewNest Administration</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 32px;">
                    <h2 style="margin-top: 0; margin-bottom: 12px; font-size: 19px; font-weight: 600; color: #111827;">New Business Added: ${businessName}</h2>
                    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                      A new business has been added to ReviewNest and is waiting for administrator review and verification.
                    </p>

                    <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0;">
                      <h3 style="margin-top: 0; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: #0f172a;">Business Overview</h3>
                      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="font-size: 13px; line-height: 24px; color: #334155;">
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; width: 140px; color: #64748b;">Business Name:</td>
                          <td style="padding: 4px 0; font-weight: 600; color: #0f172a;">${businessName}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Slug:</td>
                          <td style="padding: 4px 0;">${businessSlug}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Category:</td>
                          <td style="padding: 4px 0;">${category || 'Not specified'}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Owner:</td>
                          <td style="padding: 4px 0;">${ownerName || 'User'} (${ownerEmail || 'Unknown'})</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Contact Email:</td>
                          <td style="padding: 4px 0;">${contactEmail || 'Not provided'}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Contact Phone:</td>
                          <td style="padding: 4px 0;">${contactPhone || 'Not provided'}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Website:</td>
                          <td style="padding: 4px 0;">${website ? `<a href="${website}" style="color: #4f46e5;">${website}</a>` : 'Not provided'}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Google Review:</td>
                          <td style="padding: 4px 0; word-break: break-all;">${googleReviewUrl ? `<a href="${googleReviewUrl}" style="color: #4f46e5;">${googleReviewUrl}</a>` : 'Not provided'}</td>
                        </tr>
                      </table>
                    </div>

                    <table border="0" cellspacing="0" cellpadding="0" style="margin: 28px 0;">
                      <tr>
                        <td align="center" style="border-radius: 8px; background-color: #4f46e5;">
                          <a href="${adminPanelUrl}" target="_blank" style="font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; display: inline-block;">
                            Review & Verify in Admin Panel
                          </a>
                        </td>
                      </tr>
                    </table>

                    <p style="margin: 0; font-size: 13px; line-height: 20px; color: #64748b;">
                      Preview page: <a href="${publicPreviewUrl}" style="color: #4f46e5; text-decoration: underline;">${publicPreviewUrl}</a>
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

  const text = `
New Business Added on ReviewNest: "${businessName}"

A new business has been registered and is pending verification:
- Business Name: ${businessName}
- Slug: ${businessSlug}
- Category: ${category || 'Not specified'}
- Owner: ${ownerName || 'User'} (${ownerEmail || 'Unknown'})
- Contact Email: ${contactEmail || 'Not provided'}
- Phone: ${contactPhone || 'Not provided'}
- Website: ${website || 'Not provided'}
- Google Review URL: ${googleReviewUrl || 'Not provided'}

Review & Verify in Admin Panel:
${adminPanelUrl}

Preview:
${publicPreviewUrl}
  `.trim()

  return sendEmail({
    to: adminEmails,
    subject,
    html,
    text,
  })
}

export type AdminNotificationEvent = 'newBusiness' | 'newVendor'

export interface AdminNotificationConfigResult {
  enabled: boolean
  emails: string[]
}

/**
 * Retrieves NotificationSettings enabled state and resolved recipient email addresses.
 */
export async function getAdminNotificationConfig(
  payload: Payload,
  options?: { event?: AdminNotificationEvent },
): Promise<AdminNotificationConfigResult> {
  const emails: string[] = []
  let enabled = true

  try {
    const settings = await payload.findGlobal({
      slug: 'notification-settings',
      overrideAccess: true,
    })
    if (settings && typeof settings === 'object') {
      if (options?.event === 'newBusiness' && settings.notifyOnNewBusiness === false) {
        enabled = false
      }
      if (options?.event === 'newVendor' && settings.notifyOnNewVendor === false) {
        enabled = false
      }

      if (!enabled) {
        return { enabled: false, emails: [] }
      }

      if (settings.adminEmail && typeof settings.adminEmail === 'string' && settings.adminEmail.trim()) {
        emails.push(settings.adminEmail.trim())
      }
      if (Array.isArray(settings.additionalAdminEmails)) {
        for (const item of settings.additionalAdminEmails) {
          if (item?.email && typeof item.email === 'string' && item.email.trim()) {
            emails.push(item.email.trim())
          }
        }
      }
    }
  } catch {
    // ignore lookup error
  }

  // Fallback to environment variables if no global admin email configured
  if (emails.length === 0) {
    const fallback =
      process.env.ADMIN_EMAIL ||
      process.env.MAIL_FROM_ADDRESS ||
      process.env.MAIL_USERNAME
    if (fallback) {
      emails.push(fallback.trim())
    }
  }

  return {
    enabled,
    emails: Array.from(new Set(emails.filter(Boolean))),
  }
}

/**
 * Retrieves configured admin notification email addresses from the NotificationSettings global.
 * Falls back to environment variables if no email is configured.
 */
export async function getAdminNotificationEmails(
  payload: Payload,
  options?: { event?: AdminNotificationEvent },
): Promise<string[]> {
  const result = await getAdminNotificationConfig(payload, options)
  return result.emails
}

/* ==========================================================================
 * 4. Admin Notification Email (after new vendor user added)
 * ========================================================================== */

export interface AdminNewUserEmailParams {
  adminEmails: string | string[]
  userName: string
  userEmail: string
  userRole?: string
  userId?: string
  siteUrl?: string
}

/**
 * Sends a notification email to administrators when a new user/vendor is created.
 */
export async function sendAdminNewUserEmail({
  adminEmails,
  userName,
  userEmail,
  userRole = 'vendor',
  userId,
  siteUrl = getBaseSiteUrl(),
}: AdminNewUserEmailParams) {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '')
  const adminPanelUrl = userId
    ? `${cleanSiteUrl}/admin/collections/users/${userId}`
    : `${cleanSiteUrl}/admin/collections/users`
  const subject = `[New User Added] ${userName} (${userRole}) registered on ReviewNest`

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New User Added</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 24px; color: #111827;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 24px 32px 18px 32px; background: #1e293b; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">ReviewNest Administration</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 32px;">
                    <h2 style="margin-top: 0; margin-bottom: 12px; font-size: 19px; font-weight: 600; color: #111827;">New User Added: ${userName}</h2>
                    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 22px; color: #4b5563;">
                      A new user with the <strong>${userRole}</strong> role has been registered on ReviewNest.
                    </p>

                    <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0;">
                      <h3 style="margin-top: 0; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: #0f172a;">User Details</h3>
                      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="font-size: 13px; line-height: 24px; color: #334155;">
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; width: 140px; color: #64748b;">Full Name:</td>
                          <td style="padding: 4px 0; font-weight: 600; color: #0f172a;">${userName}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Email:</td>
                          <td style="padding: 4px 0;">${userEmail}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">Role:</td>
                          <td style="padding: 4px 0; text-transform: capitalize;">${userRole}</td>
                        </tr>
                      </table>
                    </div>

                    <table border="0" cellspacing="0" cellpadding="0" style="margin: 28px 0;">
                      <tr>
                        <td align="center" style="border-radius: 8px; background-color: #4f46e5;">
                          <a href="${adminPanelUrl}" target="_blank" style="font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; display: inline-block;">
                            View in Admin Panel
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `

  const text = `
New User Added on ReviewNest: ${userName} (${userEmail})

Role: ${userRole}
Email: ${userEmail}

View in Admin Panel:
${adminPanelUrl}
  `.trim()

  return sendEmail({
    to: adminEmails,
    subject,
    html,
    text,
  })
}

/* ==========================================================================
 * 5. Business Owner Notification (new internal feedback < 4 stars)
 * ========================================================================== */

export interface InternalFeedbackEmailParams {
  to: string
  businessName: string
  businessId: string
  rating: number
  feedback: string
  customerName?: string
  customerEmail?: string
  customerPhone?: string
  siteUrl?: string
}

/**
 * Escapes HTML special characters to prevent injection in email templates.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Sends a notification email to the business owner when a customer submits internal feedback.
 */
export async function sendInternalFeedbackNotification({
  to,
  businessName,
  rating,
  feedback,
  customerName,
  customerEmail,
  customerPhone,
  siteUrl = getBaseSiteUrl(),
}: InternalFeedbackEmailParams) {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '')
  const dashboardReviewsUrl = `${cleanSiteUrl}/dashboard/reviews`
  const safeBusinessName = escapeHtml(businessName)
  const safeFeedback = escapeHtml(feedback).replace(/\n/g, '<br />')
  const safeName = customerName ? escapeHtml(customerName) : 'Anonymous customer'
  const safeEmail = customerEmail ? escapeHtml(customerEmail) : 'Not provided'
  const safePhone = customerPhone ? escapeHtml(customerPhone) : 'Not provided'
  const subject = `[Internal Feedback] ${rating}★ feedback received for "${businessName}"`

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Internal Feedback</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 24px; color: #111827;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden;">
                <tr>
                  <td style="padding: 24px 32px; background: #dc2626; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700;">New Private Customer Feedback</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 28px 32px;">
                    <p style="margin: 0 0 16px 0; font-size: 14px; color: #4b5563;">
                      A customer rated <strong>${safeBusinessName}</strong> <strong>${rating} out of 5 stars</strong> and was routed to your internal feedback system instead of Google Reviews.
                    </p>
                    <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 16px 0;">
                      <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #991b1b;">Customer Feedback</p>
                      <p style="margin: 0; font-size: 14px; line-height: 22px; color: #1f2937;">${safeFeedback}</p>
                    </div>
                    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="font-size: 13px; line-height: 22px; color: #374151; margin: 16px 0;">
                      <tr>
                        <td style="padding: 3px 0; font-weight: 600; width: 120px; color: #6b7280;">Customer:</td>
                        <td style="padding: 3px 0;">${safeName}</td>
                      </tr>
                      <tr>
                        <td style="padding: 3px 0; font-weight: 600; color: #6b7280;">Email:</td>
                        <td style="padding: 3px 0;">${safeEmail}</td>
                      </tr>
                      <tr>
                        <td style="padding: 3px 0; font-weight: 600; color: #6b7280;">Phone:</td>
                        <td style="padding: 3px 0;">${safePhone}</td>
                      </tr>
                    </table>
                    <table border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0 8px 0;">
                      <tr>
                        <td align="center" style="border-radius: 8px; background-color: #4f46e5;">
                          <a href="${dashboardReviewsUrl}" target="_blank" style="font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; padding: 11px 24px; border-radius: 8px; display: inline-block;">
                            View Feedback in Dashboard
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `

  const text = `
New Internal Feedback for "${businessName}" (${rating}/5 stars)

Feedback:
${feedback}

Customer: ${customerName || 'Anonymous customer'}
Email: ${customerEmail || 'Not provided'}
Phone: ${customerPhone || 'Not provided'}

Manage feedback in your dashboard: ${dashboardReviewsUrl}
  `.trim()

  return sendEmail({
    to,
    subject,
    html,
    text,
  })
}
