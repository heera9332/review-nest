import { ecommercePlugin, USD } from '@payloadcms/plugin-ecommerce'
import {
  slugField,
  type CollectionAfterChangeHook,
  type CollectionAfterDeleteHook,
  type CollectionBeforeValidateHook,
  type CollectionConfig,
  type Field,
  type Plugin,
  type TabsField,
  type UploadField,
} from 'payload'
import { Users } from '@/collections/Users'
import { generateOrderNumber } from '@/lib/order-tracking'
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

const normalizeOrderTrackingBeforeValidate: CollectionBeforeValidateHook = ({
  data,
  operation,
}) => {
  if (!data) return data

  if (typeof data.trackingNumber === 'string') {
    data.trackingNumber = data.trackingNumber.trim() || null
  }
  if (typeof data.referenceNumber === 'string') {
    data.referenceNumber = data.referenceNumber.trim() || null
  }
  if (typeof data.orderNumber === 'string') {
    const trimmed = data.orderNumber.trim()
    data.orderNumber = trimmed || undefined
  }

  if (operation === 'create' && !data.orderNumber) {
    data.orderNumber = generateOrderNumber()
  }

  return data
}

const trackingSidebarFields: Field[] = [
  {
    name: 'orderNumber',
    type: 'text',
    label: 'Order Number',
    unique: true,
    index: true,
    admin: {
      position: 'sidebar',
      placeholder: 'RN-261224-ABCD',
      description: 'Auto-generated if left blank. Customers can use this ID to track their order.',
    },
  },
  {
    name: 'courierProvider',
    type: 'select',
    label: 'Courier Provider',
    defaultValue: 'dtdc',
    options: [
      { label: 'DTDC', value: 'dtdc' },
      { label: 'Other Courier', value: 'other' },
    ],
    admin: {
      position: 'sidebar',
    },
  },
  {
    name: 'trackingNumber',
    type: 'text',
    label: 'Tracking / AWB Number',
    index: true,
    admin: {
      position: 'sidebar',
      placeholder: '7D111521048',
      description: 'DTDC consignment / AWB number (cnno) used for live shipment tracking.',
    },
  },
]

const trackingTabFields: Field[] = [
  {
    type: 'row',
    fields: [
      {
        name: 'referenceNumber',
        type: 'text',
        label: 'DTDC Reference Number',
        index: true,
        admin: {
          width: '50%',
          placeholder: 'Optional customer reference number',
          description:
            'Optional customer_reference_number passed to DTDC if different from Order Number.',
        },
      },
      {
        name: 'trackingStatus',
        type: 'text',
        label: 'Latest Courier Status',
        admin: {
          width: '50%',
          readOnly: true,
          description: 'Automatically synced from DTDC Tracking API.',
        },
      },
    ],
  },
  {
    type: 'row',
    fields: [
      {
        name: 'estimatedDelivery',
        type: 'text',
        label: 'Expected Delivery Date',
        admin: {
          width: '50%',
          placeholder: 'e.g. 29 May 2025',
        },
      },
      {
        name: 'lastTrackedAt',
        type: 'date',
        label: 'Last Synced At',
        admin: {
          width: '50%',
          readOnly: true,
          date: {
            pickerAppearance: 'dayAndTime',
          },
        },
      },
    ],
  },
  {
    name: 'trackingUrl',
    type: 'text',
    label: 'External Tracking URL',
    admin: {
      placeholder: 'https://...',
      description: 'Provide a direct tracking link when using a non-DTDC courier.',
      condition: (data) => data?.courierProvider === 'other',
    },
  },
  {
    name: 'trackingPanel',
    type: 'ui',
    admin: {
      components: {
        Field: './components/admin/OrderTrackingPanel#OrderTrackingPanel',
      },
    },
  },
  {
    name: 'trackingSnapshot',
    type: 'json',
    label: 'Cached Tracking Snapshot',
    admin: {
      hidden: true,
    },
  },
]

function overrideOrdersCollection({
  defaultCollection,
}: {
  defaultCollection: CollectionConfig
}): CollectionConfig {
  const existingFields = defaultCollection.fields || []
  const tabsIndex = existingFields.findIndex((field) => field.type === 'tabs')

  let fields: Field[]
  if (tabsIndex >= 0) {
    const existingTabsField = existingFields[tabsIndex] as TabsField
    const updatedTabsField: TabsField = {
      ...existingTabsField,
      tabs: [
        ...existingTabsField.tabs,
        {
          label: 'Tracking',
          fields: trackingTabFields,
        },
      ],
    }

    fields = [
      ...existingFields.slice(0, tabsIndex),
      updatedTabsField,
      ...trackingSidebarFields,
      ...existingFields.slice(tabsIndex + 1),
    ]
  } else {
    fields = [...existingFields, ...trackingSidebarFields, ...trackingTabFields]
  }

  return {
    ...defaultCollection,
    hooks: {
      ...(defaultCollection.hooks || {}),
      beforeValidate: [
        ...(defaultCollection.hooks?.beforeValidate || []),
        normalizeOrderTrackingBeforeValidate,
      ],
    },
    admin: {
      ...defaultCollection.admin,
      useAsTitle: 'orderNumber',
      defaultColumns: [
        'orderNumber',
        'trackingNumber',
        'trackingStatus',
        'status',
        'customerEmail',
        'amount',
        'createdAt',
      ],
    },
    fields,
  }
}

/**
 * Configures the Payload ecommerce plugin with INR/USD currencies, role-based access, and custom product/variant/order fields.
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
    orders: {
      ordersCollectionOverride: overrideOrdersCollection,
    },
    products: {
      productsCollectionOverride: overrideProductsCollection,
      variants: {
        variantsCollectionOverride: overrideVariantsCollection,
      },
    },
  })
}
