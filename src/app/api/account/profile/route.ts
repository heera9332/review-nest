import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function POST(req: Request) {
  try {
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    // Authenticate user from session
    const { user } = await payload.auth({ headers })
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const { name } = body

    if (name !== undefined && typeof name !== 'string') {
      return NextResponse.json(
        { error: 'Invalid name provided.' },
        { status: 400 }
      )
    }

    const updated = await payload.update({
      collection: 'users',
      id: user.id,
      data: {
        name: (name || '').trim(),
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      },
    })
  } catch (err: unknown) {
    console.error('Profile update error:', err)
    return NextResponse.json(
      { error: 'An unexpected error occurred while updating profile.' },
      { status: 500 }
    )
  }
}
