import { seoPlugin } from '@payloadcms/plugin-seo'
import type { Plugin } from 'payload'
import { Businesses } from '@/collections/Businesses'
import { Media } from '@/collections/Media'
import { getSeoSiteURL } from '@/payload/env'

/**
 * Configures the Payload SEO plugin for Businesses and Products.
 */
export function createSeoPlugin(): Plugin {
  return seoPlugin({
    collections: [Businesses.slug, 'products'],
    uploadsCollection: Media.slug,
    generateTitle: ({ doc }) => {
      const title = doc?.name || doc?.title
      return title ? `${title} — ReviewNest` : 'ReviewNest'
    },
    generateDescription: ({ doc }) => {
      if (typeof doc?.shortDescription === 'string' && doc.shortDescription) {
        return doc.shortDescription
      }
      if (typeof doc?.description === 'string' && doc.description) {
        return doc.description
      }
      return ''
    },
    generateImage: ({ doc }) => {
      const img = doc?.featuredImage || doc?.banner || doc?.logo
      if (typeof img === 'object' && img && 'id' in img) {
        return img.id
      }
      return img || ''
    },
    generateURL: ({ doc, collectionSlug }) => {
      const siteUrl = getSeoSiteURL()
      if (collectionSlug === Businesses.slug && doc?.slug) {
        return `${siteUrl}/${doc.slug}`
      }
      if (collectionSlug === 'products' && doc?.slug) {
        return `${siteUrl}/products/${doc.slug}`
      }
      if (collectionSlug === 'products' && doc?.id) {
        return `${siteUrl}/products/${doc.id}`
      }
      return siteUrl
    },
  })
}
