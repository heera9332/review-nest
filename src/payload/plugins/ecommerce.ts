import { ecommercePlugin, USD } from '@payloadcms/plugin-ecommerce'
import {
  slugField,
  type CollectionAfterChangeHook,
  type CollectionAfterDeleteHook,
  type CollectionConfig,
  type Plugin,
  type UploadField,
} from 'payload'
import { Users } from '@/collections/Users'
import {
  revalidateProductAfterChange,
  revalidateProductAfterDelete,
  revalidateVariantAfterChange,
  revalidateVariantAfterDelete,
} from '@/lib/revalidate'
import { isStaffUser } from '@/lib/roles'

const INR = {
  code: 'INR',
  decimals: 2,
  label: 'Indian Rupee',
  symbol: '₹',
}

type EcommercePluginOptions = NonNullable<Parameters<typeof ecommercePlugin>[0]>

const ecommerceAccess: EcommercePluginOptions['access'] = {
  adminOnlyFieldAccess: ({ req }) => isStaffUser(req.user),
  adminOrPublishedStatus: ({ req }) => {
    if (isStaffUser(req.user)) return true
    return { _status: { equals: 'published' } }
  },
  isAdmin: ({ req }) => isStaffUser(req.user),
  isDocumentOwner: ({ req }) => {
    if (!req.user) return false
    return { customer: { equals: req.user.id } }
  },
  isCustomer: ({ req }) => Boolean(req.user && !isStaffUser(req.user)),
}

function appendRevalidateHooks(
  existingHooks: CollectionConfig['hooks'],
  afterChangeHook: CollectionAfterChangeHook,
  afterDeleteHook: CollectionAfterDeleteHook,
): CollectionConfig['hooks'] {
  return {
    ...(existingHooks || {}),
    afterChange: [...(existingHooks?.afterChange || []), afterChangeHook],
    afterDelete: [...(existingHooks?.afterDelete || []), afterDeleteHook],
  }
}

function createSidebarImageField({
  name,
  label,
  description,
  hasMany,
}: {
  name: string
  label: string
  description: string
  hasMany?: boolean
}): UploadField {
  return {
    name,
    type: 'upload',
    relationTo: 'media',
    label,
    ...(hasMany ? { hasMany: true } : {}),
    filterOptions: {
      mimeType: { contains: 'image' },
    },
    admin: {
      position: 'sidebar',
      description,
    },
  }
}

function overrideProductsCollection({
  defaultCollection,
}: {
  defaultCollection: CollectionConfig
}): CollectionConfig {
  return {
    ...defaultCollection,
    hooks: appendRevalidateHooks(
      defaultCollection.hooks,
      revalidateProductAfterChange,
      revalidateProductAfterDelete,
    ),
    admin: {
      ...defaultCollection.admin,
      defaultColumns: [
        'title',
        'sku',
        'prices',
        'inventory',
        ...(defaultCollection.admin?.defaultColumns?.filter(
          (col) => !['prices', 'title'].includes(col),
        ) || []),
      ],
      useAsTitle: 'title',
    },
    fields: [
      {
        name: 'title',
        type: 'text',
        required: true,
        label: 'Product Title',
      },
      slugField({
        useAsSlug: 'title',
      }),
      {
        name: 'sku',
        type: 'text',
        label: 'SKU (Stock Keeping Unit)',
        index: true,
        admin: {
          position: 'sidebar',
          description: 'Unique product identifier (e.g. PRD-001)',
        },
      },
      createSidebarImageField({
        name: 'featuredImage',
        label: 'Featured Image',
        description: 'Main product showcase image',
      }),
      createSidebarImageField({
        name: 'gallery',
        label: 'Product Gallery',
        description: 'Additional product images for carousel / gallery',
        hasMany: true,
      }),
      {
        name: 'shortDescription',
        type: 'textarea',
        label: 'Short Description',
        admin: {
          description:
            'Brief product summary displayed next to buy buttons and product listings.',
        },
      },
      {
        name: 'features',
        type: 'array',
        label: 'Key Features / Highlights',
        labels: {
          singular: 'Feature',
          plural: 'Features',
        },
        admin: {
          description: 'Key product bullet points displayed on the product page.',
        },
        fields: [
          {
            name: 'feature',
            type: 'text',
            required: true,
            label: 'Feature Description',
          },
        ],
        defaultValue: [
          { feature: 'Instant NFC tap opens your direct Google Review page' },
          { feature: 'High-resolution dynamic QR code printed on acrylic' },
          { feature: 'No subscription required for hardware standees' },
        ],
      },
      {
        name: 'description',
        type: 'richText',
        label: 'Full Description',
        admin: {
          description: 'Complete product description and specifications.',
        },
      },
      ...defaultCollection.fields,
    ],
  }
}

function overrideVariantsCollection({
  defaultCollection,
}: {
  defaultCollection: CollectionConfig
}): CollectionConfig {
  return {
    ...defaultCollection,
    hooks: appendRevalidateHooks(
      defaultCollection.hooks,
      revalidateVariantAfterChange,
      revalidateVariantAfterDelete,
    ),
    admin: {
      ...defaultCollection.admin,
      defaultColumns: ['title', 'sku', ...(defaultCollection.admin?.defaultColumns || [])],
    },
    fields: [
      ...defaultCollection.fields,
      {
        name: 'sku',
        type: 'text',
        label: 'Variant SKU',
        index: true,
        admin: {
          position: 'sidebar',
          description: 'SKU specific to this variant',
        },
      },
      createSidebarImageField({
        name: 'image',
        label: 'Variant Image',
        description: 'Image specific to this variant',
      }),
    ],
  }
}

/**
 * Configures the Payload ecommerce plugin with INR/USD currencies, role-based access, and custom product/variant fields.
 */
export function createEcommercePlugin(): Plugin {
  return ecommercePlugin({
    currencies: {
      defaultCurrency: 'INR',
      supportedCurrencies: [INR, USD],
    },
    access: ecommerceAccess,
    customers: {
      slug: Users.slug,
    },
    products: {
      productsCollectionOverride: overrideProductsCollection,
      variants: {
        variantsCollectionOverride: overrideVariantsCollection,
      },
    },
  })
}
