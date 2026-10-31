import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Businesses } from './collections/Businesses'
import { Analytics } from './collections/Analytics'
import { ReviewImports } from './collections/ReviewImports'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const s3Bucket = process.env.S3_BUCKET || ''
const s3AccessKey = process.env.S3_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY || ''
const s3SecretKey = process.env.S3_SECRET_ACCESS_KEY || process.env.S3_SECRET_KEY || ''
const s3Region = process.env.S3_REGION || 'auto'
const s3Endpoint = process.env.S3_ENDPOINT
const s3ForcePathStyle =
  process.env.S3_FORCE_PATH_STYLE !== undefined
    ? process.env.S3_FORCE_PATH_STYLE === 'true'
    : Boolean(s3Endpoint)
const s3Enabled = Boolean(s3Bucket && s3AccessKey && s3SecretKey)

export default buildConfig({
  serverURL:
    process.env.NEXT_PUBLIC_SERVER_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://reviewnest.com' : 'http://localhost:3000'),
  cors: [
    process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
    'https://reviewnest.com',
  ].filter(Boolean),
  csrf: [
    process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
    'https://reviewnest.com',
  ].filter(Boolean),
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      beforeDashboard: ['./components/admin/AnalyticsDashboardWidget#AnalyticsDashboardWidget'],
    },
  },
  collections: [Users, Media, Businesses, Analytics, ReviewImports],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  sharp,
  plugins: [
    ...(s3Enabled
      ? [
          s3Storage({
            collections: {
              [Media.slug]: true,
            },
            bucket: s3Bucket,
            config: {
              credentials: {
                accessKeyId: s3AccessKey,
                secretAccessKey: s3SecretKey,
              },
              region: s3Region,
              ...(s3Endpoint ? { endpoint: s3Endpoint } : {}),
              forcePathStyle: s3ForcePathStyle,
            },
          }),
        ]
      : []),
  ],
})
