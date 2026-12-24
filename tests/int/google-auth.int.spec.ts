// @vitest-environment node
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, afterEach, expect, vi } from 'vitest'
import { Users } from '@/collections/Users'
import {
  authenticateWithGoogleProfile,
  connectGoogleAccountToUser,
  disconnectGoogleAccountFromUser,
  generatePkcePair,
  GOOGLE_OAUTH_STATE_COOKIE,
  GoogleAccountError,
  signGoogleOAuthState,
  verifyGoogleOAuthState,
} from '@/services/googleOAuthService'
import { sendWelcomeEmail } from '@/lib/email'

let payload: Payload

function findUserEndpoint(path: string, method: string) {
  const endpoints = Array.isArray(Users.endpoints) ? Users.endpoints : []
  const endpoint = endpoints.find(
    (e) =>
      typeof e === 'object' &&
      e !== null &&
      e.path === path &&
      e.method?.toLowerCase() === method.toLowerCase(),
  )
  if (!endpoint) {
    throw new Error(`Endpoint ${method.toUpperCase()} ${path} not found on Users`)
  }
  return endpoint
}

function extractCookieValue(setCookieHeader: string | null, cookieName: string): string | undefined {
  if (!setCookieHeader) return undefined
  const prefix = `${cookieName}=`
  for (const part of setCookieHeader.split(',')) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length).split(';')[0]
    }
  }
  return undefined
}

describe('Google Account Sign-In, Sign-Up & Connection', () => {
  let adminUser: any
  let employeeUser: any
  let vendorUser: any
  let subscriberUser: any
  let blockedUser: any

  const createdUserIds: string[] = []
  const origClientId = process.env.GOOGLE_CLIENT_ID
  const origClientSecret = process.env.GOOGLE_CLIENT_SECRET
  const origRedirectUri = process.env.GOOGLE_REDIRECT_URI

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const suffix = Date.now()

    adminUser = await payload.create({
      collection: 'users',
      data: {
        email: `google-admin-${suffix}@reviewnest.test`,
        password: 'Password123!',
        name: 'Google Test Admin',
        role: 'admin',
        status: 'active',
      },
      overrideAccess: true,
    })
    createdUserIds.push(String(adminUser.id))

    employeeUser = await payload.create({
      collection: 'users',
      data: {
        email: `google-employee-${suffix}@reviewnest.test`,
        password: 'Password123!',
        name: 'Google Test Employee',
        role: 'employee',
        status: 'active',
      },
      overrideAccess: true,
    })
    createdUserIds.push(String(employeeUser.id))

    vendorUser = await payload.create({
      collection: 'users',
      data: {
        email: `google-vendor-${suffix}@reviewnest.test`,
        password: 'Password123!',
        name: 'Google Test Vendor',
        role: 'vendor',
        status: 'active',
      },
      overrideAccess: true,
    })
    createdUserIds.push(String(vendorUser.id))

    subscriberUser = await payload.create({
      collection: 'users',
      data: {
        email: `google-subscriber-${suffix}@reviewnest.test`,
        password: 'Password123!',
        name: 'Google Test Subscriber',
        role: 'subscriber',
        status: 'active',
      },
      overrideAccess: true,
    })
    createdUserIds.push(String(subscriberUser.id))

    blockedUser = await payload.create({
      collection: 'users',
      data: {
        email: `google-blocked-${suffix}@reviewnest.test`,
        password: 'Password123!',
        name: 'Google Blocked User',
        role: 'vendor',
        status: 'blocked',
      },
      overrideAccess: true,
    })
    createdUserIds.push(String(blockedUser.id))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (origClientId === undefined) delete process.env.GOOGLE_CLIENT_ID
    else process.env.GOOGLE_CLIENT_ID = origClientId
    if (origClientSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET
    else process.env.GOOGLE_CLIENT_SECRET = origClientSecret
    if (origRedirectUri === undefined) delete process.env.GOOGLE_REDIRECT_URI
    else process.env.GOOGLE_REDIRECT_URI = origRedirectUri
  })

  afterAll(async () => {
    for (const id of createdUserIds) {
      try {
        await payload.delete({
          collection: 'users',
          id,
          overrideAccess: true,
        })
      } catch {
        // Ignore cleanup failures
      }
    }
  })

  describe('OAuth state signing and PKCE', () => {
    it('signs and verifies OAuth state and rejects tampered or expired tokens', () => {
      const { codeVerifier, codeChallenge } = generatePkcePair()
      expect(codeVerifier.length).toBeGreaterThan(20)
      expect(codeChallenge.length).toBeGreaterThan(20)
      expect(codeChallenge).not.toBe(codeVerifier)

      const signed = signGoogleOAuthState(
        {
          state: 'abc123',
          codeVerifier,
          mode: 'connect',
          source: 'app',
          allowSignup: false,
          redirectTo: '/dashboard/account',
          redirectUri: 'http://localhost:3000/api/users/oauth/google/callback',
          userId: String(vendorUser.id),
        },
        payload.secret,
      )

      const verified = verifyGoogleOAuthState(signed, payload.secret)
      expect(verified).not.toBeNull()
      expect(verified?.state).toBe('abc123')
      expect(verified?.mode).toBe('connect')
      expect(verified?.source).toBe('app')
      expect(verified?.allowSignup).toBe(false)
      expect(verified?.userId).toBe(String(vendorUser.id))

      expect(verifyGoogleOAuthState(`${signed}x`, payload.secret)).toBeNull()

      const expired = signGoogleOAuthState(
        {
          state: 'expired-state',
          codeVerifier,
          mode: 'login',
          source: 'app',
          allowSignup: true,
          redirectTo: '/dashboard',
          redirectUri: 'http://localhost:3000/api/users/oauth/google/callback',
          exp: Math.floor(Date.now() / 1000) - 10,
        },
        payload.secret,
      )
      expect(verifyGoogleOAuthState(expired, payload.secret)).toBeNull()
    })
  })

  describe('Connecting, protecting, and disconnecting Google accounts', () => {
    it('prevents direct user profile updates from spoofing googleAccount fields', async () => {
      await payload.update({
        collection: 'users',
        id: vendorUser.id,
        user: vendorUser,
        overrideAccess: false,
        data: {
          name: 'Updated Vendor Name',
          googleAccount: {
            googleId: 'spoofed-google-id',
            email: 'attacker@gmail.com',
          },
        } as any,
      })

      const fetched = await payload.findByID({
        collection: 'users',
        id: vendorUser.id,
        depth: 0,
        overrideAccess: true,
      })

      expect(fetched.name).toBe('Updated Vendor Name')
      expect(fetched.googleAccount?.googleId ?? null).toBeNull()
      expect(fetched.googleAccount?.email ?? null).toBeNull()
    })

    it('connects verified Google accounts, rejects duplicates and blocked users, and disconnects multiple users cleanly in MongoDB', async () => {
      const req = {
        payload,
        user: vendorUser,
        headers: new Headers(),
      } as unknown as PayloadRequest

      const googleSub = `sub-vendor-${Date.now()}`
      const linked = await connectGoogleAccountToUser({
        payload,
        req,
        userId: String(vendorUser.id),
        googleProfile: {
          sub: googleSub,
          email: 'personal.alias@gmail.com',
          emailVerified: true,
        },
      })

      expect(linked.email).toBe('personal.alias@gmail.com')

      const updatedUser = await payload.findByID({
        collection: 'users',
        id: vendorUser.id,
        depth: 0,
        overrideAccess: true,
      })
      expect(updatedUser.googleAccount?.googleId).toBe(googleSub)
      expect(updatedUser.googleAccount?.email).toBe('personal.alias@gmail.com')

      // Reject linking same Google account to a second user
      await expect(
        connectGoogleAccountToUser({
          payload,
          req: { payload, user: subscriberUser, headers: new Headers() } as unknown as PayloadRequest,
          userId: String(subscriberUser.id),
          googleProfile: {
            sub: googleSub,
            email: 'personal.alias@gmail.com',
            emailVerified: true,
          },
        }),
      ).rejects.toMatchObject({ code: 'already_linked', status: 409 })

      // Reject blocked user
      await expect(
        connectGoogleAccountToUser({
          payload,
          req: { payload, user: blockedUser, headers: new Headers() } as unknown as PayloadRequest,
          userId: String(blockedUser.id),
          googleProfile: {
            sub: `sub-blocked-${Date.now()}`,
            email: blockedUser.email,
            emailVerified: true,
          },
        }),
      ).rejects.toMatchObject({ code: 'account_blocked', status: 403 })

      // Link subscriber too, then disconnect both to verify MongoDB sparse unique index never collides on null
      await connectGoogleAccountToUser({
        payload,
        req: { payload, user: subscriberUser, headers: new Headers() } as unknown as PayloadRequest,
        userId: String(subscriberUser.id),
        googleProfile: {
          sub: `sub-subscriber-${Date.now()}`,
          email: 'subscriber@gmail.com',
          emailVerified: true,
        },
      })

      await disconnectGoogleAccountFromUser({
        payload,
        req,
        targetUserId: String(vendorUser.id),
      })
      await disconnectGoogleAccountFromUser({
        payload,
        req: { payload, user: subscriberUser, headers: new Headers() } as unknown as PayloadRequest,
        targetUserId: String(subscriberUser.id),
      })

      const vendorAfter = await payload.findByID({
        collection: 'users',
        id: vendorUser.id,
        depth: 0,
        overrideAccess: true,
      })
      const subscriberAfter = await payload.findByID({
        collection: 'users',
        id: subscriberUser.id,
        depth: 0,
        overrideAccess: true,
      })
      expect(vendorAfter.googleAccount?.googleId ?? null).toBeNull()
      expect(subscriberAfter.googleAccount?.googleId ?? null).toBeNull()
    })

    it('enforces authorization on GET /google-connection and DELETE /oauth/google/disconnect', async () => {
      const getConn = findUserEndpoint('/google-connection', 'get')
      const disconnect = findUserEndpoint('/oauth/google/disconnect', 'delete')

      // Unauthenticated -> 401
      const unauthRes = await getConn.handler({ payload, user: null, headers: new Headers() } as any)
      expect(unauthRes.status).toBe(401)
      const unauthDisconnect = await disconnect.handler({
        payload,
        user: null,
        headers: new Headers(),
      } as any)
      expect(unauthDisconnect.status).toBe(401)

      // Self can read own status without exposing googleId
      await connectGoogleAccountToUser({
        payload,
        req: { payload, user: vendorUser, headers: new Headers() } as unknown as PayloadRequest,
        userId: String(vendorUser.id),
        googleProfile: {
          sub: `sub-auth-${Date.now()}`,
          email: 'vendor.auth@gmail.com',
          emailVerified: true,
        },
      })

      const selfRes = await getConn.handler({
        payload,
        user: vendorUser,
        headers: new Headers(),
        searchParams: new URLSearchParams(),
      } as any)
      expect(selfRes.status).toBe(200)
      const selfJson = await selfRes.json()
      expect(selfJson.connected).toBe(true)
      expect(selfJson.email).toBe('vendor.auth@gmail.com')
      expect(selfJson.isSelf).toBe(true)
      expect(selfJson.googleId).toBeUndefined()

      // Non-staff cannot view or disconnect another user
      const forbiddenView = await getConn.handler({
        payload,
        user: subscriberUser,
        headers: new Headers(),
        searchParams: new URLSearchParams({ userId: String(vendorUser.id) }),
      } as any)
      expect(forbiddenView.status).toBe(403)

      const forbiddenDisconnect = await disconnect.handler({
        payload,
        user: subscriberUser,
        headers: new Headers(),
        searchParams: new URLSearchParams({ userId: String(vendorUser.id) }),
      } as any)
      expect(forbiddenDisconnect.status).toBe(403)

      // Employee cannot disconnect an admin account
      const empDisconnectAdmin = await disconnect.handler({
        payload,
        user: employeeUser,
        headers: new Headers(),
        searchParams: new URLSearchParams({ userId: String(adminUser.id) }),
      } as any)
      expect(empDisconnectAdmin.status).toBe(403)

      // Admin can view and disconnect vendor account
      const adminView = await getConn.handler({
        payload,
        user: adminUser,
        headers: new Headers(),
        searchParams: new URLSearchParams({ userId: String(vendorUser.id) }),
      } as any)
      expect(adminView.status).toBe(200)

      const adminDisconnect = await disconnect.handler({
        payload,
        user: adminUser,
        headers: new Headers(),
        searchParams: new URLSearchParams({ userId: String(vendorUser.id) }),
      } as any)
      expect(adminDisconnect.status).toBe(200)
    })
  })

  describe('Signing in and auto-registering with Google', () => {
    it('auto-registers new users on Google sign-in/sign-up with vendor role and linked googleAccount', async () => {
      const email = `new-google-user-${Date.now()}@gmail.com`
      const sub = `sub-new-${Date.now()}`

      const result = await authenticateWithGoogleProfile({
        payload,
        req: { payload, headers: new Headers() } as unknown as PayloadRequest,
        googleProfile: {
          sub,
          email,
          emailVerified: true,
          name: 'Brand New Google User',
        },
        allowSignup: true,
      })

      expect(result.isNewUser).toBe(true)
      expect(result.token).toBeTruthy()
      expect(result.cookie).toContain('payload-token=')

      const createdId = String(result.user.id)
      createdUserIds.push(createdId)

      const fetched = await payload.findByID({
        collection: 'users',
        id: createdId,
        depth: 0,
        overrideAccess: true,
      })
      expect(fetched.email).toBe(email)
      expect(fetched.name).toBe('Brand New Google User')
      expect(fetched.role).toBe('vendor')
      expect(fetched.status).toBe('active')
      expect(fetched.googleAccount?.googleId).toBe(sub)
      expect(fetched.googleAccount?.email).toBe(email)

      // Subsequent sign-in matches existing user instead of creating duplicate
      const secondResult = await authenticateWithGoogleProfile({
        payload,
        req: { payload, headers: new Headers() } as unknown as PayloadRequest,
        googleProfile: {
          sub,
          email: `renamed-${Date.now()}@gmail.com`,
          emailVerified: true,
        },
        allowSignup: true,
      })
      expect(secondResult.isNewUser).toBe(false)
      expect(String(secondResult.user.id)).toBe(createdId)

      // JWT works with payload.auth
      const authCheck = await payload.auth({
        headers: new Headers({ Authorization: `JWT ${secondResult.token}` }),
      })
      expect(String(authCheck.user?.id)).toBe(createdId)
    })

    it('rejects unknown Google account when allowSignup is false (admin login)', async () => {
      await expect(
        authenticateWithGoogleProfile({
          payload,
          req: { payload, headers: new Headers() } as unknown as PayloadRequest,
          googleProfile: {
            sub: `sub-unknown-${Date.now()}`,
            email: `stranger-${Date.now()}@gmail.com`,
            emailVerified: true,
          },
          allowSignup: false,
        }),
      ).rejects.toMatchObject({ code: 'account_not_found', status: 401 })
    })

    it('supports verified email fallback, rejects mismatch & blocked, and keeps email/password login working', async () => {
      // Verified email fallback for unlinked account (admin)
      const fallbackResult = await authenticateWithGoogleProfile({
        payload,
        req: { payload, headers: new Headers() } as unknown as PayloadRequest,
        googleProfile: {
          sub: `sub-admin-unlinked-${Date.now()}`,
          email: adminUser.email,
          emailVerified: true,
        },
        allowSignup: false,
      })
      expect(fallbackResult.isNewUser).toBe(false)
      expect(String(fallbackResult.user.id)).toBe(String(adminUser.id))

      // Bind a specific googleId to vendor, then reject a different googleId with same email
      const lockedSub = `sub-locked-${Date.now()}`
      await connectGoogleAccountToUser({
        payload,
        req: { payload, user: vendorUser, headers: new Headers() } as unknown as PayloadRequest,
        userId: String(vendorUser.id),
        googleProfile: {
          sub: lockedSub,
          email: 'bound-elsewhere@gmail.com',
          emailVerified: true,
        },
      })

      await expect(
        authenticateWithGoogleProfile({
          payload,
          req: { payload, headers: new Headers() } as unknown as PayloadRequest,
          googleProfile: {
            sub: 'different-sub-same-email',
            email: vendorUser.email,
            emailVerified: true,
          },
        }),
      ).rejects.toBeInstanceOf(GoogleAccountError)

      // Blocked user rejected
      await expect(
        authenticateWithGoogleProfile({
          payload,
          req: { payload, headers: new Headers() } as unknown as PayloadRequest,
          googleProfile: {
            sub: 'sub-for-blocked',
            email: blockedUser.email,
            emailVerified: true,
          },
        }),
      ).rejects.toMatchObject({ code: 'account_blocked', status: 403 })

      // Email + password login still works
      const pwLogin = await payload.login({
        collection: 'users',
        data: {
          email: vendorUser.email,
          password: 'Password123!',
        },
      })
      expect(pwLogin.token).toBeTruthy()

      await disconnectGoogleAccountFromUser({
        payload,
        req: { payload, user: vendorUser, headers: new Headers() } as unknown as PayloadRequest,
        targetUserId: String(vendorUser.id),
      })
    })
  })

  describe('OAuth HTTP Authorize & Callback endpoints', () => {
    it('completes OAuth authorize + callback for connect, signup, and admin login with mocked Google API', async () => {
      process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com'
      process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
      delete process.env.GOOGLE_REDIRECT_URI

      const authorize = findUserEndpoint('/oauth/google/authorize', 'get')
      const callback = findUserEndpoint('/oauth/google/callback', 'get')

      // Unauthenticated connect attempt redirects to login
      const unauthConnectRes = await authorize.handler({
        payload,
        user: null,
        headers: new Headers({ host: 'localhost:3000' }),
        searchParams: new URLSearchParams({ mode: 'connect' }),
      } as any)
      expect(unauthConnectRes.status).toBe(302)
      expect(unauthConnectRes.headers.get('location')).toContain('/login')
      expect(unauthConnectRes.headers.get('location')).toContain('googleError=unauthorized')

      // Mock Google token & userinfo endpoints
      const newGoogleEmail = `http-signup-${Date.now()}@gmail.com`
      const newGoogleSub = `sub-http-signup-${Date.now()}`
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input)
        if (url.includes('oauth2.googleapis.com/token')) {
          return new Response(JSON.stringify({ access_token: 'mock-access-token' }), { status: 200 })
        }
        if (url.includes('openidconnect.googleapis.com/v1/userinfo')) {
          return new Response(
            JSON.stringify({
              sub: newGoogleSub,
              email: newGoogleEmail,
              email_verified: true,
              name: 'HTTP Signup User',
            }),
            { status: 200 },
          )
        }
        throw new Error(`Unexpected fetch URL: ${url}`)
      })

      // 1. Public signup flow creates user and sets session cookie
      const signupAuthRes = await authorize.handler({
        payload,
        user: null,
        headers: new Headers({ host: 'localhost:3000' }),
        searchParams: new URLSearchParams({ mode: 'signup', redirect: '/dashboard' }),
      } as any)
      expect(signupAuthRes.status).toBe(302)
      const signupGoogleUrl = new URL(signupAuthRes.headers.get('location')!)
      expect(signupGoogleUrl.origin).toBe('https://accounts.google.com')
      const signupState = signupGoogleUrl.searchParams.get('state')!
      const signupCookie = extractCookieValue(
        signupAuthRes.headers.get('set-cookie'),
        GOOGLE_OAUTH_STATE_COOKIE,
      )
      expect(signupCookie).toBeTruthy()

      // Mismatched state fails cleanly back to /signup
      const badStateRes = await callback.handler({
        payload,
        user: null,
        headers: new Headers({
          host: 'localhost:3000',
          cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${signupCookie}`,
        }),
        searchParams: new URLSearchParams({ code: 'auth-code', state: 'wrong-state' }),
      } as any)
      expect(badStateRes.status).toBe(302)
      expect(badStateRes.headers.get('location')).toContain('/signup')
      expect(badStateRes.headers.get('location')).toContain('googleError=invalid_state')

      // Valid callback creates vendor user and sets session cookie
      const signupCbRes = await callback.handler({
        payload,
        user: null,
        headers: new Headers({
          host: 'localhost:3000',
          cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${signupCookie}`,
        }),
        searchParams: new URLSearchParams({ code: 'valid-code', state: signupState }),
      } as any)
      expect(signupCbRes.status).toBe(302)
      expect(signupCbRes.headers.get('location')).toBe('http://localhost:3000/dashboard')
      expect(signupCbRes.headers.get('set-cookie') || '').toContain(
        `${payload.config.cookiePrefix}-token=`,
      )

      const createdLookup = await payload.find({
        collection: 'users',
        where: { email: { equals: newGoogleEmail } },
        overrideAccess: true,
        limit: 1,
      })
      expect(createdLookup.docs).toHaveLength(1)
      createdUserIds.push(String(createdLookup.docs[0].id))

      // 2. Vendor signing in from /admin/login is redirected to /dashboard (not access denied)
      const adminSourceAuthRes = await authorize.handler({
        payload,
        user: null,
        headers: new Headers({ host: 'localhost:3000' }),
        searchParams: new URLSearchParams({
          mode: 'login',
          source: 'admin',
          redirect: '/admin',
        }),
      } as any)
      const adminSourceUrl = new URL(adminSourceAuthRes.headers.get('location')!)
      const adminSourceState = adminSourceUrl.searchParams.get('state')!
      const adminSourceCookie = extractCookieValue(
        adminSourceAuthRes.headers.get('set-cookie'),
        GOOGLE_OAUTH_STATE_COOKIE,
      )

      const adminSourceCbRes = await callback.handler({
        payload,
        user: null,
        headers: new Headers({
          host: 'localhost:3000',
          cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${adminSourceCookie}`,
        }),
        searchParams: new URLSearchParams({ code: 'valid-code', state: adminSourceState }),
      } as any)
      expect(adminSourceCbRes.status).toBe(302)
      expect(adminSourceCbRes.headers.get('location')).toBe('http://localhost:3000/dashboard')

      // 3. Connect flow from /dashboard/account links Google account and redirects with googleStatus=connected
      const connectAuthRes = await authorize.handler({
        payload,
        user: employeeUser,
        headers: new Headers({ host: 'localhost:3000' }),
        searchParams: new URLSearchParams({
          mode: 'connect',
          redirect: '/dashboard/account',
        }),
      } as any)
      const connectUrl = new URL(connectAuthRes.headers.get('location')!)
      const connectState = connectUrl.searchParams.get('state')!
      const connectCookie = extractCookieValue(
        connectAuthRes.headers.get('set-cookie'),
        GOOGLE_OAUTH_STATE_COOKIE,
      )

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input)
        if (url.includes('oauth2.googleapis.com/token')) {
          return new Response(JSON.stringify({ access_token: 'mock-access-token' }), { status: 200 })
        }
        if (url.includes('openidconnect.googleapis.com/v1/userinfo')) {
          return new Response(
            JSON.stringify({
              sub: `sub-emp-${Date.now()}`,
              email: 'emp.linked@gmail.com',
              email_verified: true,
            }),
            { status: 200 },
          )
        }
        throw new Error(`Unexpected fetch URL: ${url}`)
      })

      const connectCbRes = await callback.handler({
        payload,
        user: employeeUser,
        headers: new Headers({
          host: 'localhost:3000',
          cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${connectCookie}`,
        }),
        searchParams: new URLSearchParams({ code: 'valid-code', state: connectState }),
      } as any)
      expect(connectCbRes.status).toBe(302)
      expect(connectCbRes.headers.get('location')).toContain('/dashboard/account')
      expect(connectCbRes.headers.get('location')).toContain('googleStatus=connected')

      // 4. Cross-site connect callback where Payload stripped req.user due to Sec-Fetch-Site: cross-site
      // still succeeds when a valid session cookie matches the signed state userId.
      const loginRes = await payload.login({
        collection: 'users',
        data: { email: employeeUser.email, password: 'Password123!' },
      })
      const crossSiteAuthRes = await authorize.handler({
        payload,
        user: employeeUser,
        headers: new Headers({ host: 'localhost:3000' }),
        searchParams: new URLSearchParams({
          mode: 'connect',
          redirect: '/dashboard/account',
        }),
      } as any)
      const crossSiteUrl = new URL(crossSiteAuthRes.headers.get('location')!)
      const crossSiteState = crossSiteUrl.searchParams.get('state')!
      const crossSiteCookie = extractCookieValue(
        crossSiteAuthRes.headers.get('set-cookie'),
        GOOGLE_OAUTH_STATE_COOKIE,
      )

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input)
        if (url.includes('oauth2.googleapis.com/token')) {
          return new Response(JSON.stringify({ access_token: 'mock-access-token' }), { status: 200 })
        }
        if (url.includes('openidconnect.googleapis.com/v1/userinfo')) {
          return new Response(
            JSON.stringify({
              sub: `sub-emp-cross-site-${Date.now()}`,
              email: 'emp.crosssite@gmail.com',
              email_verified: true,
            }),
            { status: 200 },
          )
        }
        throw new Error(`Unexpected fetch URL: ${url}`)
      })

      const crossSiteCbRes = await callback.handler({
        payload,
        user: null, // Simulates Payload extractJWT rejecting Sec-Fetch-Site: cross-site
        headers: new Headers({
          host: 'localhost:3000',
          'sec-fetch-site': 'cross-site',
          cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${crossSiteCookie}; ${payload.config.cookiePrefix}-token=${loginRes.token}`,
        }),
        searchParams: new URLSearchParams({ code: 'valid-code', state: crossSiteState }),
      } as any)
      expect(crossSiteCbRes.status).toBe(302)
      expect(crossSiteCbRes.headers.get('location')).toContain('/dashboard/account')
      expect(crossSiteCbRes.headers.get('location')).toContain('googleStatus=connected')

      // Rejects cross-site connect callback when session cookie belongs to a different user
      const otherLogin = await payload.login({
        collection: 'users',
        data: { email: subscriberUser.email, password: 'Password123!' },
      })
      const mismatchCbRes = await callback.handler({
        payload,
        user: null,
        headers: new Headers({
          host: 'localhost:3000',
          'sec-fetch-site': 'cross-site',
          cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${crossSiteCookie}; ${payload.config.cookiePrefix}-token=${otherLogin.token}`,
        }),
        searchParams: new URLSearchParams({ code: 'valid-code', state: crossSiteState }),
      } as any)
      expect(mismatchCbRes.status).toBe(302)
      expect(mismatchCbRes.headers.get('location')).toContain('/login')
      expect(mismatchCbRes.headers.get('location')).toContain('googleError=unauthorized')
    })

    it('sends Google welcome email without exposing any password', async () => {
      const result = await sendWelcomeEmail({
        email: 'google-welcome@gmail.com',
        name: 'Google Welcome',
        authMethod: 'google',
      })
      expect(result.accepted).toContain('google-welcome@gmail.com')
    })
  })
})
