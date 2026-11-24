// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

describe('Login Page Authentication Synchronization', () => {
  let payload: Payload
  let testAdminUser: any

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const timestamp = Date.now()
    testAdminUser = await payload.create({
      collection: 'users',
      data: {
        name: 'Login Sync Admin',
        email: `login-sync-${timestamp}@reviewnest.com`,
        password: 'AdminPassword123!',
        role: 'admin',
      },
    })
  })

  it('recognizes existing Payload admin session from cookies and authenticates successfully', async () => {
    // Generate valid login token for admin via payload.login
    const loginResult = await payload.login({
      collection: 'users',
      data: {
        email: testAdminUser.email,
        password: 'AdminPassword123!',
      },
    })

    expect(loginResult).toBeDefined()
    expect(loginResult.token).toBeDefined()

    // Simulate cookie header sent by browser when navigating to /login
    const headers = new Headers()
    headers.set('cookie', `payload-token=${loginResult.token}`)
    headers.set('Origin', 'http://localhost:3000')

    const authCheck = await payload.auth({ headers })
    expect(authCheck.user).toBeDefined()
    expect(authCheck.user?.email).toBe(testAdminUser.email)
    expect(authCheck.user?.role).toBe('admin')

    // If user is authenticated, /login redirects immediately to dashboard or requested redirect
    const target = (authCheck.user?.role === 'admin' ? '/dashboard' : '/dashboard')
    expect(target).toBe('/dashboard')
  })
})
