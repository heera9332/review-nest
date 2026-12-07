import type { Plugin } from 'payload'
import { createEcommercePlugin } from './ecommerce'
import { createS3StoragePlugin } from './s3'
import { createSeoPlugin } from './seo'

/**
 * Assembles all active Payload plugins for the application config.
 */
export function createPlugins(): Plugin[] {
  return [createEcommercePlugin(), createSeoPlugin(), createS3StoragePlugin()].filter(
    (plugin): plugin is Plugin => plugin !== null,
  )
}
