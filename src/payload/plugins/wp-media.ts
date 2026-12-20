import { wordpressMedia } from '@heera9332/payload-wp-media'
import type { Plugin } from 'payload'
import { Media } from '@/collections/Media'
import { isStaffUser } from '@/lib/roles'

/**
 * Configures the WordPress Media Library storage plugin for the Media collection.
 * Schema fields stay registered when credentials are missing so generated types remain consistent.
 */
export function createWordPressMediaPlugin(): Plugin {
  const endpoint = process.env.WP_MEDIA_URL || ''
  const username = process.env.WP_MEDIA_USERNAME || ''
  const applicationPassword = process.env.WP_MEDIA_APPLICATION_PASSWORD || ''
  const enabled = Boolean(endpoint && username && applicationPassword)
  const proxy = process.env.WP_MEDIA_PROXY === 'true'

  return wordpressMedia({
    endpoint,
    username,
    applicationPassword,
    collection: Media.slug,
    enabled,
    proxy,
    admin: {
      access: (req) => isStaffUser(req.user),
    },
  })
}
