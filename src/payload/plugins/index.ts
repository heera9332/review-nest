import type { Plugin } from 'payload'
import { createEcommercePlugin } from './ecommerce'
import { createSeoPlugin } from './seo'
import { createWordPressMediaPlugin } from './wp-media'

/**
 * Assembles all active Payload plugins for the application config.
 */
export function createPlugins(): Plugin[] {
  return [createEcommercePlugin(), createSeoPlugin(), createWordPressMediaPlugin()].filter(
    (plugin): plugin is Plugin => plugin !== null,
  )
}
