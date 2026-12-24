import crypto from 'crypto'
import type { CollectionConfig, PayloadRequest } from 'payload'
import {
  sendWelcomeEmail,
  sendAdminNewUserEmail,
  getAdminNotificationConfig,
} from '@/lib/email'
import { isAdminUser, isStaffUser } from '@/lib/roles'
import {
  authenticateWithGoogleProfile,
  buildGoogleAuthorizeUrl,
  buildOAuthStateCookieHeader,
  connectGoogleAccountToUser,
  disconnectGoogleAccountFromUser,
  exchangeCodeForGoogleProfile,
  formatGoogleConnectionStatus,
  generatePkcePair,
  getGoogleOAuthConfig,
  GoogleAccountError,
  readOAuthStateCookie,
  resolveCallbackSessionUserId,
  resolveGoogleRedirectUri,
  resolveRequestOrigin,
  resolveSafeOAuthRedirect,
  signGoogleOAuthState,
  verifyGoogleOAuthState,
} from '@/services/googleOAuthService'

/**
 * Prevents direct mutation of `googleAccount` outside trusted OAuth service operations.
 */
export function protectGoogleAccountFields({
  data,
  req,
  operation,
  originalDoc,
}: {
  data: Record<string, unknown>
  req: PayloadRequest
  operation: 'create' | 'update'
  originalDoc?: Record<string, unknown>
}): void {
  if (req.context?.allowGoogleAccountMutation) return

  if (operation === 'update' && originalDoc && 'googleAccount' in data) {
    data.googleAccount = originalDoc.googleAccount
  } else if (operation === 'create' && 'googleAccount' in data) {
    delete data.googleAccount
  }
}

export const usersEndpoints: NonNullable<CollectionConfig['endpoints']> = [
  {
    path: '/google-connection',
    method: 'get',
    handler: async (req) => {
      if (!req.user?.id) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      const requestedUserId =
        req.searchParams?.get('userId') ||
        (typeof req.query?.userId === 'string' ? req.query.userId : '') ||
        ''
      const targetUserId = requestedUserId.trim() || String(req.user.id)
      const isSelf = String(targetUserId) === String(req.user.id)

      if (!isSelf && !isStaffUser(req.user)) {
        return Response.json({ error: 'Forbidden' }, { status: 403 })
      }

      let targetUser: Record<string, unknown> | null = null
      try {
        targetUser = (await req.payload.findByID({
          collection: 'users',
          id: targetUserId,
          depth: 0,
          overrideAccess: true,
          req,
        })) as unknown as Record<string, unknown>
      } catch {
        return Response.json({ error: 'User not found' }, { status: 404 })
      }

      const isTargetAdmin = targetUser?.role === 'admin'
      const canDisconnect = isSelf || isAdminUser(req.user) || (isStaffUser(req.user) && !isTargetAdmin)

      return Response.json({
        ...formatGoogleConnectionStatus(targetUser),
        isSelf,
        canDisconnect,
      })
    },
  },
  {
    path: '/oauth/google/authorize',
    method: 'get',
    handler: async (req) => {
      const adminRoute = req.payload.config.routes?.admin || '/admin'
      const origin = resolveRequestOrigin(req)
      const isHttps = origin.startsWith('https://')

      const rawMode =
        req.searchParams?.get('mode') ||
        (typeof req.query?.mode === 'string' ? req.query.mode : 'login')
      const mode = rawMode === 'connect' ? 'connect' : rawMode === 'signup' ? 'signup' : 'login'

      const rawSource =
        req.searchParams?.get('source') ||
        (typeof req.query?.source === 'string' ? req.query.source : 'app')
      const source = rawSource === 'admin' ? 'admin' : 'app'

      // Public app login/signup allows auto-registration; admin login only authenticates existing users.
      const allowSignup = mode !== 'connect' && source !== 'admin'

      const rawRedirect =
        req.searchParams?.get('redirect') ||
        (typeof req.query?.redirect === 'string' ? req.query.redirect : undefined)

      const fallbackRedirect =
        mode === 'connect'
          ? source === 'admin'
            ? `${adminRoute}/account`
            : '/dashboard/account'
          : source === 'admin'
            ? adminRoute
            : '/dashboard'

      const redirectTo = resolveSafeOAuthRedirect(rawRedirect, fallbackRedirect)

      const errorTarget =
        mode === 'connect'
          ? source === 'admin'
            ? `${adminRoute}/account`
            : '/dashboard/account'
          : source === 'admin'
            ? `${adminRoute}/login`
            : mode === 'signup'
              ? '/signup'
              : '/login'

      const buildRedirectUrl = (path: string, params?: Record<string, string>) => {
        const url = new URL(path, origin)
        if (params) {
          for (const [k, v] of Object.entries(params)) {
            url.searchParams.set(k, v)
          }
        }
        return url.toString()
      }

      const oauthConfig = getGoogleOAuthConfig()
      if (!oauthConfig) {
        return Response.redirect(
          buildRedirectUrl(errorTarget, { googleError: 'not_configured' }),
          302,
        )
      }

      if (mode === 'connect') {
        if (!req.user?.id) {
          const loginTarget = source === 'admin' ? `${adminRoute}/login` : '/login'
          return Response.redirect(
            buildRedirectUrl(loginTarget, {
              googleError: 'unauthorized',
              redirect: fallbackRedirect,
            }),
            302,
          )
        }

        const currentUser = await req.payload.findByID({
          collection: 'users',
          id: String(req.user.id),
          depth: 0,
          overrideAccess: true,
          req,
        })

        if (!currentUser || currentUser.status === 'blocked' || currentUser.status === 'pending') {
          return Response.redirect(
            buildRedirectUrl(errorTarget, {
              googleError:
                currentUser?.status === 'blocked' ? 'account_blocked' : 'account_inactive',
            }),
            302,
          )
        }
      }

      const state = crypto.randomBytes(32).toString('hex')
      const { codeVerifier, codeChallenge } = generatePkcePair()
      const redirectUri = resolveGoogleRedirectUri(req, oauthConfig)

      const signedState = signGoogleOAuthState(
        {
          state,
          codeVerifier,
          mode,
          source,
          allowSignup,
          redirectTo,
          redirectUri,
          userId: mode === 'connect' ? String(req.user!.id) : undefined,
        },
        req.payload.secret,
      )

      const authorizeUrl = buildGoogleAuthorizeUrl({
        clientId: oauthConfig.clientId,
        redirectUri,
        state,
        codeChallenge,
        loginHint: mode === 'connect' && req.user?.email ? String(req.user.email) : undefined,
      })

      const headers = new Headers({
        Location: authorizeUrl,
      })
      headers.append('Set-Cookie', buildOAuthStateCookieHeader(signedState, isHttps))

      return new Response(null, { status: 302, headers })
    },
  },
  {
    path: '/oauth/google/callback',
    method: 'get',
    handler: async (req) => {
      const adminRoute = req.payload.config.routes?.admin || '/admin'
      const origin = resolveRequestOrigin(req)
      const isHttps = origin.startsWith('https://')
      const clearCookie = buildOAuthStateCookieHeader('', isHttps, 0)

      const redirectWithCookie = (
        path: string,
        params?: Record<string, string>,
        extraCookie?: string,
      ) => {
        const url = new URL(path, origin)
        if (params) {
          for (const [k, v] of Object.entries(params)) {
            url.searchParams.set(k, v)
          }
        }
        const headers = new Headers({ Location: url.toString() })
        headers.append('Set-Cookie', clearCookie)
        if (extraCookie) {
          headers.append('Set-Cookie', extraCookie)
        }
        return new Response(null, { status: 302, headers })
      }

      const rawStateCookie = readOAuthStateCookie(req)
      const statePayload = verifyGoogleOAuthState(rawStateCookie, req.payload.secret)
      const isAdminSource = statePayload?.source === 'admin'
      const errorFallback =
        statePayload?.mode === 'connect'
          ? isAdminSource
            ? `${adminRoute}/account`
            : '/dashboard/account'
          : isAdminSource
            ? `${adminRoute}/login`
            : statePayload?.mode === 'signup'
              ? '/signup'
              : '/login'

      const oauthError =
        req.searchParams?.get('error') ||
        (typeof req.query?.error === 'string' ? req.query.error : '')
      if (oauthError) {
        return redirectWithCookie(errorFallback, { googleError: 'oauth_denied' })
      }

      const code =
        req.searchParams?.get('code') ||
        (typeof req.query?.code === 'string' ? req.query.code : '')
      const returnedState =
        req.searchParams?.get('state') ||
        (typeof req.query?.state === 'string' ? req.query.state : '')

      if (!statePayload || !code || !returnedState || statePayload.state !== returnedState) {
        return redirectWithCookie(errorFallback, { googleError: 'invalid_state' })
      }

      const oauthConfig = getGoogleOAuthConfig()
      if (!oauthConfig) {
        return redirectWithCookie(errorFallback, { googleError: 'not_configured' })
      }

      try {
        const googleProfile = await exchangeCodeForGoogleProfile({
          code,
          codeVerifier: statePayload.codeVerifier,
          redirectUri: statePayload.redirectUri,
          config: oauthConfig,
        })

        if (statePayload.mode === 'connect') {
          const sessionUserId = await resolveCallbackSessionUserId(req)
          if (!sessionUserId || !statePayload.userId || sessionUserId !== statePayload.userId) {
            const loginTarget = isAdminSource ? `${adminRoute}/login` : '/login'
            return redirectWithCookie(loginTarget, {
              googleError: 'unauthorized',
              redirect: isAdminSource ? `${adminRoute}/account` : '/dashboard/account',
            })
          }

          await connectGoogleAccountToUser({
            payload: req.payload,
            req,
            userId: sessionUserId,
            googleProfile,
          })

          const safeTarget = resolveSafeOAuthRedirect(
            statePayload.redirectTo,
            isAdminSource ? `${adminRoute}/account` : '/dashboard/account',
          )
          return redirectWithCookie(safeTarget, { googleStatus: 'connected' })
        }

        const { cookie: sessionCookie, user: authedUser } = await authenticateWithGoogleProfile({
          payload: req.payload,
          req,
          googleProfile,
          allowSignup: statePayload.allowSignup,
        })

        const defaultTarget = isAdminSource ? adminRoute : '/dashboard'
        let safeTarget = resolveSafeOAuthRedirect(statePayload.redirectTo, defaultTarget)

        // If a non-staff user signs in from /admin/login, send them to /dashboard instead of an access denied page.
        if (
          safeTarget.startsWith(adminRoute) &&
          !isStaffUser(authedUser as { role?: string | null })
        ) {
          safeTarget = '/dashboard'
        }

        return redirectWithCookie(safeTarget, undefined, sessionCookie)
      } catch (err) {
        const codeValue =
          err instanceof GoogleAccountError
            ? err.code
            : err instanceof Error && err.message.startsWith('google_')
              ? err.message
              : 'oauth_failed'
        return redirectWithCookie(errorFallback, { googleError: codeValue })
      }
    },
  },
  {
    path: '/oauth/google/disconnect',
    method: 'delete',
    handler: async (req) => {
      if (!req.user?.id) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      const actor = await req.payload.findByID({
        collection: 'users',
        id: String(req.user.id),
        depth: 0,
        overrideAccess: true,
        req,
      })

      if (!actor || actor.status === 'blocked' || actor.status === 'pending') {
        return Response.json({ error: 'Forbidden' }, { status: 403 })
      }

      let bodyUserId = ''
      try {
        if (typeof req.json === 'function') {
          const parsed = (await req.json()) as { userId?: string | number } | undefined
          if (parsed?.userId !== undefined && parsed?.userId !== null) {
            bodyUserId = String(parsed.userId)
          }
        }
      } catch {
        // Optional body
      }

      const requestedUserId =
        req.searchParams?.get('userId') ||
        (typeof req.query?.userId === 'string' ? req.query.userId : '') ||
        bodyUserId

      const targetUserId = requestedUserId.trim() || String(req.user.id)
      const isSelf = String(targetUserId) === String(req.user.id)

      if (!isSelf) {
        if (!isStaffUser(req.user)) {
          return Response.json({ error: 'Forbidden' }, { status: 403 })
        }
        try {
          const targetUser = await req.payload.findByID({
            collection: 'users',
            id: targetUserId,
            depth: 0,
            overrideAccess: true,
            req,
          })
          if (targetUser?.role === 'admin' && !isAdminUser(req.user)) {
            return Response.json({ error: 'Forbidden' }, { status: 403 })
          }
        } catch {
          return Response.json({ error: 'User not found' }, { status: 404 })
        }
      }

      try {
        await disconnectGoogleAccountFromUser({
          payload: req.payload,
          req,
          targetUserId,
        })
      } catch (err) {
        if (err instanceof GoogleAccountError) {
          return Response.json({ error: err.message, code: err.code }, { status: err.status })
        }
        throw err
      }

      return Response.json({
        success: true,
        ...formatGoogleConnectionStatus(null),
      })
    },
  },
]

export const Users: CollectionConfig = {
  slug: 'users',

  admin: {
    useAsTitle: 'email',
  },

  endpoints: usersEndpoints,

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
      ({ req, data, operation, originalDoc }) => {
        if (operation === 'create') {
          if (!data.role) {
            data.role = 'vendor'
          }
          if (data?.password && !req.context?.googleSignup) {
            req.context = req.context || {}
            req.context.rawSignupPassword = data.password
          }
        }
        protectGoogleAccountFields({
          data: data as Record<string, unknown>,
          req,
          operation,
          originalDoc: originalDoc as Record<string, unknown> | undefined,
        })
        return data
      },
    ],
    afterChange: [
      async ({ doc, req, operation }) => {
        if (operation === 'create' && doc?.email) {
          const isGoogleSignup = Boolean(req.context?.googleSignup)
          const rawPassword = isGoogleSignup
            ? ''
            : (req.context?.rawSignupPassword as string) || ''
          const userName =
            doc.name ||
            ((doc as Record<string, unknown>).displayName as string) ||
            doc.email.split('@')[0]

          // Send welcome email to the new user (never include random password for Google sign-ups)
          try {
            await sendWelcomeEmail({
              email: doc.email,
              name: userName,
              password: rawPassword,
              authMethod: isGoogleSignup ? 'google' : 'password',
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

    /* ---------------------------
     * Connected Google Account
     * --------------------------- */
    {
      name: 'googleAccountSettings',
      type: 'ui',
      label: 'Google Account',
      admin: {
        components: {
          Field: './components/admin/GoogleAccountSettings#GoogleAccountSettings',
        },
      },
    },
    {
      name: 'googleAccount',
      type: 'group',
      admin: {
        hidden: true,
      },
      access: {
        read: ({ req, doc, id }) => {
          if (!req.user?.id) return false
          const targetId = doc?.id ?? id
          if (
            targetId !== undefined &&
            targetId !== null &&
            String(targetId) === String(req.user.id)
          ) {
            return true
          }
          return isStaffUser(req.user)
        },
        update: () => false,
      },
      fields: [
        {
          name: 'googleId',
          type: 'text',
          unique: true,
          index: true,
        },
        {
          name: 'email',
          type: 'text',
        },
        {
          name: 'connectedAt',
          type: 'date',
          admin: {
            date: {
              pickerAppearance: 'dayAndTime',
            },
          },
        },
      ],
    },
  ],
}

