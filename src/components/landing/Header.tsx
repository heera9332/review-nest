import React from 'react'
import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Navbar } from './Navbar'
import type { Product } from '@/payload-types'

interface HeaderProps {
  skipAuth?: boolean
}

/**
 * Server Component: Fetches published products and current authenticated user
 * via Payload during SSR/SSG and renders the sticky Navbar.
 */
export async function Header({ skipAuth = false }: HeaderProps = {}) {
  let products: Product[] = []
  let user: { email?: string; role?: string; name?: string } | null = null

  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })

    const productsPromise = payload.find({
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

    const authPromise = skipAuth
      ? Promise.resolve({ user: null })
      : getHeaders().then((headers) => payload.auth({ headers }))

    const [productsRes, authRes] = await Promise.all([productsPromise, authPromise])
    products = productsRes.docs as Product[]
    if (authRes.user) {
      user = {
        email: authRes.user.email,
        role: authRes.user.role,
        name: authRes.user.name || undefined,
      }
    }
  } catch (error) {
    // Graceful fallback if database connection is pending or empty
    console.error('[Header SSR] Failed to fetch products:', error)
  }

  return <Navbar products={products} user={user} />
}
