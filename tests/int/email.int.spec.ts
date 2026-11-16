import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { getSmtpConfig, getMailTransporter, sendEmail, verifySmtpConnection } from '@/lib/email'
import { Users } from '@/collections/Users'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

describe('SMTP and Nodemailer Integration', () => {
  const originalEnv = { ...process.env }
  let payload: Payload

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  describe('Configuration Parsing', () => {
    it('reads SMTP configuration from MAIL_* environment variables', () => {
      process.env.MAIL_HOST = 'smtp.hostinger.com'
      process.env.MAIL_PORT = '465'
      process.env.MAIL_USERNAME = 'reviewnest@vipdigitalhub.com'
      process.env.MAIL_PASSWORD = 'secretpassword'
      process.env.MAIL_ENCRYPTION = 'ssl'
      process.env.MAIL_FROM_ADDRESS = 'reviewnest@vipdigitalhub.com'
      process.env.MAIL_FROM_NAME = 'Reviewnest'

      const smtpConfig = getSmtpConfig()
      expect(smtpConfig.host).toBe('smtp.hostinger.com')
      expect(smtpConfig.port).toBe(465)
      expect(smtpConfig.secure).toBe(true)
      expect(smtpConfig.auth?.user).toBe('reviewnest@vipdigitalhub.com')
      expect(smtpConfig.auth?.pass).toBe('secretpassword')
      expect(smtpConfig.fromAddress).toBe('reviewnest@vipdigitalhub.com')
      expect(smtpConfig.fromName).toBe('Reviewnest')
    })

    it('falls back to SMTP_* environment variables when MAIL_* are omitted', () => {
      delete process.env.MAIL_HOST
      delete process.env.MAIL_PORT
      delete process.env.MAIL_USERNAME
      delete process.env.MAIL_PASSWORD
      delete process.env.MAIL_ENCRYPTION
      delete process.env.MAIL_FROM_ADDRESS
      delete process.env.MAIL_FROM_NAME

      process.env.SMTP_HOST = 'smtp.example.com'
      process.env.SMTP_PORT = '587'
      process.env.SMTP_USER = 'smtpuser@example.com'
      process.env.SMTP_PASS = 'smtppass'
      process.env.SMTP_FROM_ADDRESS = 'noreply@example.com'
      process.env.SMTP_FROM_NAME = 'Example App'

      const smtpConfig = getSmtpConfig()
      expect(smtpConfig.host).toBe('smtp.example.com')
      expect(smtpConfig.port).toBe(587)
      expect(smtpConfig.secure).toBe(false)
      expect(smtpConfig.auth?.user).toBe('smtpuser@example.com')
      expect(smtpConfig.auth?.pass).toBe('smtppass')
      expect(smtpConfig.fromAddress).toBe('noreply@example.com')
      expect(smtpConfig.fromName).toBe('Example App')
    })

    it('throws when attempting to send email without a configured SMTP host', async () => {
      delete process.env.MAIL_HOST
      delete process.env.SMTP_HOST

      await expect(
        sendEmail({
          to: 'test@example.com',
          subject: 'Test Subject',
          text: 'Test Body',
        })
      ).rejects.toThrow('SMTP host is not configured')
    })
  })

  describe('Live SMTP Connection Handshake', () => {
    it('verifies SMTP server connectivity and authentication successfully', async () => {
      // Uses credentials provided in .env
      const isConnected = await verifySmtpConnection()
      expect(isConnected).toBe(true)
    }, 15000)
  })

  describe('Payload CMS Nodemailer Adapter Integration', () => {
    it('initializes Payload with email adapter configured from environment', () => {
      expect(payload.email).toBeDefined()
      expect(payload.email?.defaultFromAddress).toBe('reviewnest@vipdigitalhub.com')
      expect(payload.email?.defaultFromName).toBe('Reviewnest')
      expect(typeof payload.sendEmail).toBe('function')
    })

    it('successfully sends an email via payload.sendEmail using nodemailer adapter', async () => {
      const result = (await payload.sendEmail({
        to: 'reviewnest@vipdigitalhub.com',
        subject: 'Vitest Automated Payload Email Check',
        html: '<p>Payload CMS SMTP automated test</p>',
      })) as { accepted?: string[]; response?: string; messageId?: string }

      expect(result).toBeDefined()
      expect(result.accepted).toContain('reviewnest@vipdigitalhub.com')
      expect(result.response).toMatch(/^250/)
      expect(result.messageId).toBeDefined()
    }, 15000)
  })

  describe('Password Reset Template Generation', () => {
    it('generates the correct subject and HTML email with frontend reset link', async () => {
      const authConfig = typeof Users.auth === 'object' ? Users.auth : null
      expect(authConfig).toBeDefined()
      expect(authConfig?.forgotPassword).toBeDefined()

      const generateEmailSubject = authConfig?.forgotPassword?.generateEmailSubject
      const generateEmailHTML = authConfig?.forgotPassword?.generateEmailHTML

      expect(typeof generateEmailSubject).toBe('function')
      expect(typeof generateEmailHTML).toBe('function')

      if (generateEmailSubject && generateEmailHTML) {
        const subject = await generateEmailSubject({
          token: 'test-token-12345',
          user: { name: 'Alice Doe', email: 'alice@example.com' },
          req: {} as any,
        })
        expect(subject).toBe('Reset your ReviewNest password')

        const html = await generateEmailHTML({
          token: 'test-token-12345',
          user: { name: 'Alice Doe', email: 'alice@example.com' },
          req: {} as any,
        })

        expect(html).toContain('Hello Alice Doe')
        expect(html).toContain('/reset-password?token=test-token-12345')
        expect(html).toContain('ReviewNest')
        expect(html).toContain('Reset Password')
      }
    })
  })
})
