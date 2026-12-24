import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Analytics } from './collections/Analytics'
import { Businesses } from './collections/Businesses'
import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { ReviewImports } from './collections/ReviewImports'
import { Reviews } from './collections/Reviews'
import { Users } from './collections/Users'
import { ContactSettings } from './globals/ContactSettings'
import { NotificationSettings } from './globals/NotificationSettings'
import { createEmailAdapter } from './payload/email'
import { getAllowedOrigins, getServerURL } from './payload/env'
import { createPlugins } from './payload/plugins'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const allowedOrigins = getAllowedOrigins()
const emailAdapter = createEmailAdapter()

export default buildConfig({
  serverURL: getServerURL(),
  cors: allowedOrigins,
  csrf: allowedOrigins,
  ...(emailAdapter ? { email: emailAdapter } : {}),
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      afterLogin: ['./components/admin/GoogleLoginSection#GoogleLoginSection'],
      beforeDashboard: ['./components/admin/AnalyticsDashboardWidget#AnalyticsDashboardWidget'],
    },
  },
  collections: [Users, Media, Businesses, Categories, Analytics, Reviews, ReviewImports],
  globals: [ContactSettings, NotificationSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  sharp,
  plugins: createPlugins(),
})
