import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function POST(req: Request) {
  try {
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    // 1. Authenticate user from request session
    const { user } = await payload.auth({ headers })
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to update your password.' },
        { status: 401 }
      )
    }

    // 2. Parse request body
    const body = await req.json()
    const { currentPassword, newPassword, confirmPassword } = body

    if (!currentPassword) {
      return NextResponse.json(
        { error: 'Please enter your current password.' },
        { status: 400 }
      )
    }

    if (!newPassword || typeof newPassword !== 'string') {
      return NextResponse.json(
        { error: 'Please enter a valid new password.' },
        { status: 400 }
      )
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      )
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New password and confirmation do not match.' },
        { status: 400 }
      )
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'New password must be different from your current password.' },
        { status: 400 }
      )
    }

    // 3. Verify current password
    try {
      await payload.login({
        collection: 'users',
        data: {
          email: user.email,
          password: currentPassword,
        },
      })
    } catch {
      return NextResponse.json(
        { error: 'Current password is incorrect. Please check and try again.' },
        { status: 400 }
      )
    }

    // 4. Update password
    await payload.update({
      collection: 'users',
      id: user.id,
      data: {
        password: newPassword,
      },
    })

    // 5. Generate fresh token to keep user seamlessly logged in
    const freshLogin = await payload.login({
      collection: 'users',
      data: {
        email: user.email,
        password: newPassword,
      },
    })

    const response = NextResponse.json({
      success: true,
      message: 'Password updated successfully.',
    })

    if (freshLogin?.token) {
      response.cookies.set('payload-token', freshLogin.token, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7200,
      })
    }

    return response
  } catch (err: unknown) {
    console.error('Password update error:', err)
    return NextResponse.json(
      { error: 'An unexpected error occurred while updating password. Please try again.' },
      { status: 500 }
    )
  }
}
