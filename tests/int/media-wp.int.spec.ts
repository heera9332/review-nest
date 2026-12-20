import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('Media WordPress Storage', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('uploads, retrieves, and deletes a media file', async () => {
    // Valid 1x1 transparent PNG buffer
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    )
    const testFilename = `test-media-wp-${Date.now()}.png`

    const createdDoc = await payload.create({
      collection: 'media',
      data: {
        alt: 'Test WP Upload Media',
      },
      file: {
        data: pngBuffer,
        name: testFilename,
        mimetype: 'image/png',
        size: pngBuffer.length,
      },
    })

    try {
      expect(createdDoc).toBeDefined()
      expect(createdDoc.id).toBeDefined()
      expect(createdDoc.filename).toBe(testFilename)
      expect(createdDoc.mimeType).toBe('image/png')
      expect(createdDoc.alt).toBe('Test WP Upload Media')
      expect(createdDoc.url).toContain(testFilename)
      expect(createdDoc.wordpress?.attachmentId).toBeTypeOf('number')

      const foundDoc = await payload.findByID({
        collection: 'media',
        id: createdDoc.id,
      })

      expect(foundDoc).toBeDefined()
      expect(foundDoc.filename).toBe(testFilename)
      expect(foundDoc.wordpress?.attachmentId).toBe(createdDoc.wordpress?.attachmentId)
    } finally {
      await payload.delete({
        collection: 'media',
        id: createdDoc.id,
      })
    }

    const remaining = await payload.find({
      collection: 'media',
      where: {
        id: { equals: createdDoc.id },
      },
    })
    expect(remaining.docs.length).toBe(0)
  })
})
