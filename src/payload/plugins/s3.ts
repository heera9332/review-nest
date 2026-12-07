import { s3Storage } from '@payloadcms/storage-s3'
import type { Plugin } from 'payload'
import { Media } from '@/collections/Media'

/**
 * Creates the S3 storage plugin for the Media collection when bucket and credentials are configured.
 */
export function createS3StoragePlugin(): Plugin | null {
  const bucket = process.env.S3_BUCKET || ''
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY || ''
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || process.env.S3_SECRET_KEY || ''

  if (!bucket || !accessKeyId || !secretAccessKey) {
    return null
  }

  const region = process.env.S3_REGION || 'auto'
  const endpoint = process.env.S3_ENDPOINT
  const forcePathStyle =
    process.env.S3_FORCE_PATH_STYLE !== undefined
      ? process.env.S3_FORCE_PATH_STYLE === 'true'
      : Boolean(endpoint)

  return s3Storage({
    collections: {
      [Media.slug]: true,
    },
    bucket,
    config: {
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      region,
      ...(endpoint ? { endpoint } : {}),
      forcePathStyle,
    },
  })
}
