import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import {
  getSmtpConfig,
  getMailTransporter,
  sendEmail,
  verifySmtpConnection,
  sendWelcomeEmail,
  sendBusinessVerifiedEmail,
  sendAdminNewBusinessNotification,
  sendAdminNewUserEmail,
  getAdminNotificationEmails,
  getAdminNotificationConfig,
} from '@/lib/email'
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
    vi.restoreAllMocks()
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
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

  describe('1. Welcome Email After Signup', () => {
    it('sends welcome email with site url, login url, username, and password', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValueOnce({
        messageId: 'mock-welcome-id',
      } as any)

      await sendWelcomeEmail({
        email: 'newuser@example.com',
        name: 'John Doe',
        password: 'PlainTextPassword123!',
        siteUrl: 'http://localhost:3000',
      })

      expect(sendMailSpy).toHaveBeenCalledTimes(1)
      const callArgs = sendMailSpy.mock.calls[0][0] as any
      expect(callArgs.to).toBe('newuser@example.com')
      expect(callArgs.subject).toContain('Welcome to ReviewNest')
      expect(callArgs.html).toContain('http://localhost:3000')
      expect(callArgs.html).toContain('http://localhost:3000/login')
      expect(callArgs.html).toContain('newuser@example.com')
      expect(callArgs.html).toContain('PlainTextPassword123!')
      expect(callArgs.text).toContain('PlainTextPassword123!')
    })

    it('triggers welcome email on user signup via Users collection hooks', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValue({
        messageId: 'mock-signup-welcome',
      } as any)

      const uniqueEmail = `signup-test-${Date.now()}@example.com`
      const testUser = await payload.create({
        collection: 'users',
        data: {
          name: 'Signup Tester',
          email: uniqueEmail,
          password: 'SecretSignupPass99!',
          role: 'vendor',
        },
      })

      expect(testUser).toBeDefined()
      expect(testUser.email).toBe(uniqueEmail)

      // Wait a moment for fire-and-forget promise to trigger
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(sendMailSpy).toHaveBeenCalled()
      const callArgs = sendMailSpy.mock.calls[0][0] as any
      expect(callArgs.to).toBe(uniqueEmail)
      expect(callArgs.html).toContain('Signup Tester')
      expect(callArgs.html).toContain('SecretSignupPass99!')
    })
  })

  describe('2. Business Verified Email', () => {
    it('sends congratulations email when a business is verified', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValueOnce({
        messageId: 'mock-verified-id',
      } as any)

      await sendBusinessVerifiedEmail({
        to: 'owner@business.com',
        businessName: 'Apex Dental Care',
        businessSlug: 'apex-dental-care',
        ownerName: 'Dr. Smith',
        siteUrl: 'http://localhost:3000',
      })

      expect(sendMailSpy).toHaveBeenCalledTimes(1)
      const callArgs = sendMailSpy.mock.calls[0][0] as any
      expect(callArgs.to).toBe('owner@business.com')
      expect(callArgs.subject).toContain('verified on ReviewNest')
      expect(callArgs.html).toContain('Apex Dental Care')
      expect(callArgs.html).toContain('http://localhost:3000/apex-dental-care')
      expect(callArgs.html).toContain('Verified Business')
      expect(callArgs.text).toContain('http://localhost:3000/apex-dental-care')
    })

    it('triggers verification email when admin sets isVerified to true on a business', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValue({
        messageId: 'mock-auto-verified',
      } as any)

      const timestamp = Date.now()
      // Create owner user
      const owner = await payload.create({
        collection: 'users',
        data: {
          name: 'Verification Owner',
          email: `owner-verify-${timestamp}@example.com`,
          password: 'Password123!',
          role: 'vendor',
        },
      })

      // Create unverified business
      const business = await payload.create({
        collection: 'businesses',
        data: {
          name: `Unverified Clinic ${timestamp}`,
          slug: `unverified-clinic-${timestamp}`,
          owner: owner.id,
          googleReviewUrl: 'https://search.google.com/local/writereview?placeid=123',
          isVerified: false,
          status: 'active',
        },
      })

      expect(business.isVerified).toBe(false)
      sendMailSpy.mockClear()

      // Admin updates isVerified to true
      await payload.update({
        collection: 'businesses',
        id: business.id,
        data: {
          isVerified: true,
        },
      })

      // Wait a moment for fire-and-forget hook
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(sendMailSpy).toHaveBeenCalled()
      const callArgs = sendMailSpy.mock.calls[0][0] as any
      expect(callArgs.to).toBe(owner.email)
      expect(callArgs.subject).toContain('verified on ReviewNest')
      expect(callArgs.html).toContain(business.name)
    })
  })

  describe('3. Admin Notification Email on New Business', () => {
    it('sends notification email to admins with business details and review link', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValueOnce({
        messageId: 'mock-admin-id',
      } as any)

      await sendAdminNewBusinessNotification({
        adminEmails: ['admin@reviewnest.com'],
        businessName: 'Bella Vista Italian',
        businessSlug: 'bella-vista-italian',
        businessId: 'biz-12345',
        category: 'restaurant',
        contactEmail: 'contact@bellavista.com',
        contactPhone: '+1-555-0199',
        website: 'https://bellavista.com',
        googleReviewUrl: 'https://g.page/r/bellavista',
        ownerEmail: 'chef@bellavista.com',
        ownerName: 'Mario Rossi',
        siteUrl: 'http://localhost:3000',
      })

      expect(sendMailSpy).toHaveBeenCalledTimes(1)
      const callArgs = sendMailSpy.mock.calls[0][0] as any
      expect(callArgs.to).toEqual(['admin@reviewnest.com'])
      expect(callArgs.subject).toContain('[New Business Added]')
      expect(callArgs.subject).toContain('Bella Vista Italian')
      expect(callArgs.html).toContain('Bella Vista Italian')
      expect(callArgs.html).toContain('bella-vista-italian')
      expect(callArgs.html).toContain('Mario Rossi')
      expect(callArgs.html).toContain('contact@bellavista.com')
      expect(callArgs.html).toContain('http://localhost:3000/admin/collections/businesses/biz-12345')
      expect(callArgs.html).toContain('http://localhost:3000/bella-vista-italian')
      expect(callArgs.text).toContain('Review & Verify in Admin Panel')
    })

    it('triggers admin notification email when a new business is created', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValue({
        messageId: 'mock-new-biz-admin',
      } as any)

      const timestamp = Date.now()
      const owner = await payload.create({
        collection: 'users',
        data: {
          name: 'Restaurant Owner',
          email: `newbiz-owner-${timestamp}@example.com`,
          password: 'Password123!',
          role: 'vendor',
        },
      })

      // Allow background user creation emails to settle before clearing spy
      await new Promise((resolve) => setTimeout(resolve, 100))
      sendMailSpy.mockClear()

      const restaurantCategoryRes = await payload.find({
        collection: 'categories',
        where: { slug: { equals: 'restaurants-food' } },
        limit: 1,
        overrideAccess: true,
      })
      const restaurantCategoryId = restaurantCategoryRes.docs[0]?.id

      const newBizName = `New Coffee Shop ${timestamp}`
      const newBizSlug = `new-coffee-shop-${timestamp}`
      const business = await payload.create({
        collection: 'businesses',
        data: {
          name: newBizName,
          slug: newBizSlug,
          owner: owner.id,
          category: restaurantCategoryId,
          email: 'contact@coffeeshop.com',
          phone: '+1 234 567 890',
          website: 'https://mycoffeeshop.com',
          googleReviewUrl: 'https://search.google.com/local/writereview?placeid=coffee123',
          status: 'active',
        },
      })

      expect(business).toBeDefined()
      expect(business.name).toBe(newBizName)

      // Wait a moment for fire-and-forget hook
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(sendMailSpy).toHaveBeenCalled()
      const bizCall = sendMailSpy.mock.calls.find((call) => {
        const args = call[0] as any
        return args.subject && args.subject.includes('[New Business Added]')
      })
      expect(bizCall).toBeDefined()
      const callArgs = bizCall![0] as any
      expect(callArgs.subject).toContain('[New Business Added]')
      expect(callArgs.html).toContain(newBizName)
      expect(callArgs.html).toContain('contact@coffeeshop.com')
      expect(callArgs.html).toContain(owner.email)
    })
  })

  describe('4. Global Notification Settings & Admin Notification Routing', () => {
    it('defaults user role to vendor when creating a new user and sends password in email', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValue({
        messageId: 'mock-vendor-pwd',
      } as any)

      const timestamp = Date.now()
      const vendorEmail = `vendor-auto-${timestamp}@example.com`
      const vendorPassword = 'VendorPassword987!'

      const newUser = await payload.create({
        collection: 'users',
        data: {
          name: 'Auto Vendor User',
          email: vendorEmail,
          password: vendorPassword,
          // role omitted intentionally to verify default role is vendor
        } as any,
      })

      expect(newUser).toBeDefined()
      expect(newUser.role).toBe('vendor')

      await new Promise((resolve) => setTimeout(resolve, 100))

      // Verify welcome email received the password
      const welcomeCall = sendMailSpy.mock.calls.find((call) => {
        const args = call[0] as any
        return args.to === vendorEmail && args.subject.includes('Welcome')
      })

      expect(welcomeCall).toBeDefined()
      const welcomeArgs = welcomeCall![0] as any
      expect(welcomeArgs.html).toContain(vendorPassword)
      expect(welcomeArgs.text).toContain(vendorPassword)
    })

    it('routes admin notifications to the admin email and additional emails configured in NotificationSettings, and restores settings', async () => {
      const transporter = getMailTransporter()
      expect(transporter).toBeDefined()
      const sendMailSpy = vi.spyOn(transporter!, 'sendMail').mockResolvedValue({
        messageId: 'mock-global-admin',
      } as any)

      const previousSettings = await payload.findGlobal({
        slug: 'notification-settings',
        overrideAccess: true,
      })

      const configuredAdmin = `custom-admin-${Date.now()}@reviewnest.com`
      const additionalAdmin = `extra-admin-${Date.now()}@reviewnest.com`

      try {
        // 1. Configure adminEmail and additionalAdminEmails in NotificationSettings global
        await payload.updateGlobal({
          slug: 'notification-settings',
          data: {
            adminEmail: configuredAdmin,
            additionalAdminEmails: [{ email: additionalAdmin }],
            notifyOnNewBusiness: true,
            notifyOnNewVendor: true,
          },
        })

        // Verify helper reads both
        const resolvedEmails = await getAdminNotificationEmails(payload)
        expect(resolvedEmails).toContain(configuredAdmin)
        expect(resolvedEmails).toContain(additionalAdmin)

        sendMailSpy.mockClear()

        // 2. Create a new user (vendor) and verify admin receives notification at configured emails
        const timestamp = Date.now()
        const vendorUser = await payload.create({
          collection: 'users',
          data: {
            name: 'Jane Vendor',
            email: `jane-vendor-${timestamp}@example.com`,
            password: 'JaneVendorPass123!',
            role: 'vendor',
          },
        })

        const adminCall = sendMailSpy.mock.calls.find((call) => {
          const args = call[0] as any
          return (
            Array.isArray(args.to) &&
            args.to.includes(configuredAdmin) &&
            args.to.includes(additionalAdmin) &&
            args.subject.includes('[New User Added]')
          )
        })

        expect(adminCall).toBeDefined()
        const adminArgs = adminCall![0] as any
        expect(adminArgs.html).toContain('Jane Vendor')
        expect(adminArgs.html).toContain('vendor')

        sendMailSpy.mockClear()

        // 3. Create a business and verify admin notification goes to configuredAdmin & additionalAdmin
        const business = await payload.create({
          collection: 'businesses',
          data: {
            name: `Configured Admin Cafe ${timestamp}`,
            slug: `configured-admin-cafe-${timestamp}`,
            owner: vendorUser.id,
            googleReviewUrl: 'https://g.page/r/test',
            status: 'active',
          },
          context: { disableRevalidate: true },
        })

        expect(business).toBeDefined()

        const bizAdminCall = sendMailSpy.mock.calls.find((call) => {
          const args = call[0] as any
          return (
            Array.isArray(args.to) &&
            args.to.includes(configuredAdmin) &&
            args.to.includes(additionalAdmin) &&
            args.subject.includes('[New Business Added]')
          )
        })

        expect(bizAdminCall).toBeDefined()
        const bizArgs = bizAdminCall![0] as any
        expect(bizArgs.html).toContain(`Configured Admin Cafe ${timestamp}`)

        // 4. Verify notifyOnNewVendor / notifyOnNewBusiness checkboxes are respected
        await payload.updateGlobal({
          slug: 'notification-settings',
          data: {
            notifyOnNewVendor: false,
            notifyOnNewBusiness: false,
          },
        })

        const vendorCfg = await getAdminNotificationConfig(payload, { event: 'newVendor' })
        expect(vendorCfg.enabled).toBe(false)
        expect(vendorCfg.emails).toEqual([])

        const bizCfg = await getAdminNotificationConfig(payload, { event: 'newBusiness' })
        expect(bizCfg.enabled).toBe(false)
        expect(bizCfg.emails).toEqual([])

        sendMailSpy.mockClear()

        const silentVendor = await payload.create({
          collection: 'users',
          data: {
            name: 'Silent Vendor',
            email: `silent-vendor-${timestamp}@example.com`,
            password: 'SilentPassword123!',
            role: 'vendor',
          },
        })

        expect(
          sendMailSpy.mock.calls.some((call) =>
            String((call[0] as any).subject || '').includes('[New User Added]'),
          ),
        ).toBe(false)
        expect(
          sendMailSpy.mock.calls.some((call) =>
            String((call[0] as any).subject || '').includes('Welcome'),
          ),
        ).toBe(true)

        sendMailSpy.mockClear()

        await payload.create({
          collection: 'businesses',
          data: {
            name: `Silent Cafe ${timestamp}`,
            slug: `silent-cafe-${timestamp}`,
            owner: silentVendor.id,
            googleReviewUrl: 'https://g.page/r/silent',
            status: 'active',
          },
          context: { disableRevalidate: true },
        })

        expect(
          sendMailSpy.mock.calls.some((call) =>
            String((call[0] as any).subject || '').includes('[New Business Added]'),
          ),
        ).toBe(false)
      } finally {
        await payload.updateGlobal({
          slug: 'notification-settings',
          data: {
            adminEmail: previousSettings?.adminEmail || '',
            additionalAdminEmails: Array.isArray(previousSettings?.additionalAdminEmails)
              ? previousSettings.additionalAdminEmails.map((item) => ({ email: item.email }))
              : [],
            notifyOnNewBusiness: previousSettings?.notifyOnNewBusiness ?? true,
            notifyOnNewVendor: previousSettings?.notifyOnNewVendor ?? true,
          },
        })
      }
    })
  })
})
