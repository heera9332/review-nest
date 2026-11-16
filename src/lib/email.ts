import nodemailer, { type Transporter } from 'nodemailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'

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

let cachedTransporter: Transporter | null = null

/**
 * Returns a nodemailer transporter instance configured with current SMTP settings.
 */
export function getMailTransporter(): Transporter | null {
  const config = getSmtpConfig()

  if (!config.host) {
    return null
  }

  if (!cachedTransporter) {
    const transportOptions: SMTPTransport.Options = {
      host: config.host,
      port: config.port,
      secure: config.secure,
      ...(config.auth ? { auth: config.auth } : {}),
    }

    cachedTransporter = nodemailer.createTransport(transportOptions)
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

/**
 * Sends an email using the configured SMTP transporter.
 */
export async function sendEmail(options: SendMailOptions) {
  const transporter = getMailTransporter()
  const config = getSmtpConfig()

  if (!transporter) {
    throw new Error('SMTP host is not configured. Please set MAIL_HOST or SMTP_HOST in .env')
  }

  const from = options.from || `"${config.fromName}" <${config.fromAddress}>`

  return transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
    replyTo: options.replyTo,
  })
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
