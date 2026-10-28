import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function POST(req: Request) {
  try {
    const headers = await getHeaders()
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 })
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Only image files (PNG, JPG, WebP, SVG) are allowed.' },
        { status: 400 }
      )
    }

    // Max 10MB limit
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds maximum limit of 10MB.' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    const mediaDoc = await payload.create({
      collection: 'media',
      data: {
        alt: file.name,
      },
      file: {
        data: buffer,
        mimetype: file.type,
        name: file.name.replace(/[^a-zA-Z0-9.-]/g, '_'),
        size: file.size,
      },
      overrideAccess: true,
    })

    return NextResponse.json({
      success: true,
      doc: {
        id: String(mediaDoc.id),
        url: mediaDoc.url,
        filename: mediaDoc.filename,
      },
    })
  } catch (err: unknown) {
    console.error('Vendor upload error:', err)
    const msg = err instanceof Error ? err.message : 'Failed to upload media file'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
