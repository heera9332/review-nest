import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Product } from '@/payload-types'

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/

/**
 * Fetch all published products ordered by newest first.
 */
export async function getPublishedProducts(): Promise<Product[]> {
  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    const docs: Product[] = []
    let page = 1
    let hasNextPage = true

    while (hasNextPage) {
      const res = await payload.find({
        collection: 'products',
        where: {
          _status: { equals: 'published' },
        },
        sort: '-createdAt',
        depth: 1,
        limit: 100,
        page,
        overrideAccess: true,
      })

      docs.push(...(res.docs as Product[]))
      hasNextPage = res.hasNextPage
      page += 1
    }

    return docs
  } catch (err) {
    console.error('[getPublishedProducts] Failed to fetch products:', err)
    return []
  }
}

/**
 * Fetch all published product slugs (falling back to id if slug is absent)
 * for Next.js generateStaticParams on /shop/[slug].
 */
export async function getPublishedProductSlugs(): Promise<Array<{ slug: string }>> {
  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    const seen = new Set<string>()
    const params: Array<{ slug: string }> = []
    let page = 1
    let hasNextPage = true

    while (hasNextPage) {
      const res = await payload.find({
        collection: 'products',
        where: {
          _status: { equals: 'published' },
        },
        select: {
          slug: true,
        },
        limit: 100,
        page,
        depth: 0,
        overrideAccess: true,
      })

      for (const doc of res.docs) {
        const param = doc.slug || doc.id
        if (param && !seen.has(param)) {
          seen.add(param)
          params.push({ slug: param })
        }
      }

      hasNextPage = res.hasNextPage
      page += 1
    }

    return params
  } catch (err) {
    console.error('[getPublishedProductSlugs] Failed to fetch product slugs:', err)
    return []
  }
}

/**
 * Fetch a single published product by slug or MongoDB ObjectId.
 * Deduplicated per render pass with React cache() so generateMetadata and the page share one query.
 */
export const getProductBySlugOrId = cache(async (slug: string): Promise<Product | null> => {
  if (!slug) return null

  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const isObjectId = OBJECT_ID_REGEX.test(slug)

    const res = await payload.find({
      collection: 'products',
      where: {
        and: [
          { _status: { equals: 'published' } },
          isObjectId
            ? {
                or: [{ slug: { equals: slug } }, { id: { equals: slug } }],
              }
            : { slug: { equals: slug } },
        ],
      },
      depth: 2,
      limit: 1,
      overrideAccess: true,
    })

    return (res.docs[0] as Product | undefined) ?? null
  } catch (err) {
    console.error(`[getProductBySlugOrId] Failed to fetch product "${slug}":`, err)
    return null
  }
} )

/**
 * Fetch published related products excluding the current product.
 */
export async function getRelatedProducts(
  excludeProductId: string,
  limit = 3,
): Promise<Product[]> {
  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    const res = await payload.find({
      collection: 'products',
      where: {
        and: [
          { _status: { equals: 'published' } },
          { id: { not_equals: excludeProductId } },
        ],
      },
      limit,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
    })

    return res.docs as Product[]
  } catch (err) {
    console.error('[getRelatedProducts] Failed to fetch related products:', err)
    return []
  }
}
