import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import type { Config } from 'payload'
import { getSmtpConfig } from '@/lib/email'

/**
 * Creates Payload's Nodemailer adapter when an SMTP host is configured, reusing shared SMTP env parsing.
 */
export function createEmailAdapter(): Config['email'] | undefined {
  const smtp = getSmtpConfig()
  if (!smtp.host) {
    return undefined
  }

  return nodemailerAdapter({
    defaultFromAddress: smtp.fromAddress,
    defaultFromName: smtp.fromName,
    transportOptions: {
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      ...(smtp.auth ? { auth: smtp.auth } : {}),
    },
  })
}
