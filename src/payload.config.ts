import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { ecommercePlugin } from '@payloadcms/plugin-ecommerce'
import { seoPlugin } from '@payloadcms/plugin-seo'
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

// SMTP Configuration (supports MAIL_* and SMTP_* variables)
const smtpHost = process.env.MAIL_HOST || process.env.SMTP_HOST
const smtpPort = Number(process.env.MAIL_PORT || process.env.SMTP_PORT || 465)
const smtpUser =
  process.env.MAIL_USERNAME ||
  process.env.MAIL_USER ||
  process.env.SMTP_USER ||
  process.env.SMTP_USERNAME
const smtpPass =
  process.env.MAIL_PASSWORD ||
  process.env.MAIL_PASS ||
  process.env.SMTP_PASS ||
  process.env.SMTP_PASSWORD
const smtpEncryption = (process.env.MAIL_ENCRYPTION || '').toLowerCase()
const smtpSecure =
  smtpEncryption === 'ssl' ||
  smtpPort === 465 ||
  process.env.SMTP_SECURE === 'true'

const smtpFromAddress =
  process.env.MAIL_FROM_ADDRESS ||
  process.env.SMTP_FROM_ADDRESS ||
  smtpUser ||
  'reviewnest@vipdigitalhub.com'

const smtpFromName =
  process.env.MAIL_FROM_NAME ||
  process.env.SMTP_FROM_NAME ||
  'Reviewnest'

const emailAdapter = smtpHost
  ? nodemailerAdapter({
      defaultFromAddress: smtpFromAddress,
      defaultFromName: smtpFromName,
      transportOptions: {
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        ...(smtpUser && smtpPass
          ? {
              auth: {
                user: smtpUser,
                pass: smtpPass,
              },
            }
          : {}),
      },
    })
  : undefined

export default buildConfig({
  serverURL:
    process.env.NEXT_PUBLIC_SERVER_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://reviewnest.com' : 'http://localhost:3000'),
  cors: [
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
    'https://reviewnest.com',
    'https://reviewnest.vipdigitalhub.com',
  ].filter(Boolean) as string[],
  csrf: [
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
    'https://reviewnest.com',
    'https://reviewnest.vipdigitalhub.com',
  ].filter(Boolean) as string[],
  ...(emailAdapter ? { email: emailAdapter } : {}),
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
    ecommercePlugin({
      access: {
        adminOnlyFieldAccess: ({ req }) => req.user?.role === 'admin',
        adminOrPublishedStatus: ({ req }) => {
          if (req.user?.role === 'admin') return true
          return { _status: { equals: 'published' } }
        },
        isAdmin: ({ req }) => req.user?.role === 'admin',
        isDocumentOwner: ({ req }) => {
          if (!req.user) return false
          return { customer: { equals: req.user.id } }
        },
        isCustomer: ({ req }) => Boolean(req.user && req.user.role !== 'admin'),
      },
      customers: {
        slug: Users.slug,
      },
      products: {
        productsCollectionOverride: ({ defaultCollection }) => ({
          ...defaultCollection,
          admin: {
            ...defaultCollection.admin,
            defaultColumns: ['title', ...(defaultCollection.admin?.defaultColumns || [])],
            useAsTitle: 'title',
          },
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
            },
            {
              name: 'description',
              type: 'richText',
            },
            ...defaultCollection.fields,
          ],
        }),
      },
    }),
    seoPlugin({
      collections: [Businesses.slug, 'products'],
      uploadsCollection: Media.slug,
      generateTitle: ({ doc }) => {
        const title = doc?.name || doc?.title
        return title ? `${title} — ReviewNest` : 'ReviewNest'
      },
      generateDescription: ({ doc }) => {
        if (typeof doc?.description === 'string') return doc.description
        return ''
      },
      generateURL: ({ doc, collectionSlug }) => {
        const siteUrl = (
          process.env.SITE_URL ||
          process.env.NEXT_PUBLIC_SERVER_URL ||
          'http://localhost:3000'
        ).replace(/\/+$/, '')
        if (collectionSlug === Businesses.slug && doc?.slug) {
          return `${siteUrl}/${doc.slug}`
        }
        if (collectionSlug === 'products' && doc?.id) {
          return `${siteUrl}/products/${doc.id}`
        }
        return siteUrl
      },
    }),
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
