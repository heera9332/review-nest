import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect, afterAll } from 'vitest'

let payload: Payload

describe('Media S3 Storage', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('uploads, retrieves, and deletes a media file', async () => {
    // 1x1 transparent PNG buffer
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAKey=',
      'base64'
    )
    const testFilename = `test-media-s3-${Date.now()}.png`

    const createdDoc = await payload.create({
      collection: 'media',
      data: {
        alt: 'Test S3 Upload Media',
      },
      file: {
        data: pngBuffer,
        name: testFilename,
        mimetype: 'image/png',
        size: pngBuffer.length,
      },
    })

    expect(createdDoc).toBeDefined()
    expect(createdDoc.id).toBeDefined()
    expect(createdDoc.filename).toBe(testFilename)
    expect(createdDoc.mimeType).toBe('image/png')
    expect(createdDoc.alt).toBe('Test S3 Upload Media')
    expect(createdDoc.url).toContain(testFilename)

    // Verify findByID
    const foundDoc = await payload.findByID({
      collection: 'media',
      id: createdDoc.id,
    })

    expect(foundDoc).toBeDefined()
    expect(foundDoc.filename).toBe(testFilename)

    // Clean up
    await payload.delete({
      collection: 'media',
      id: createdDoc.id,
    })

    const remaining = await payload.find({
      collection: 'media',
      where: {
        id: { equals: createdDoc.id },
      },
    })
    expect(remaining.docs.length).toBe(0)
  })
})
