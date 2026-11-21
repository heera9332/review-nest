import React from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Navbar } from './Navbar'
import type { Product } from '@/payload-types'

/**
 * Server Component: Fetches published products via Payload Local API during SSR
 * and renders the sticky Navbar with the dynamic Standby Products Menu.
 */
export async function Header() {
  let products: Product[] = []

  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const res = await payload.find({
      collection: 'products',
      where: {
        _status: {
          equals: 'published',
        },
      },
      limit: 8,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
    })
    products = res.docs as Product[]
  } catch (error) {
    // Graceful fallback if database connection is pending or empty
    console.error('[Header SSR] Failed to fetch products:', error)
  }

  return <Navbar products={products} />
}
