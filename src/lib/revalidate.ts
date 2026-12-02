import { revalidatePath } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

/**
 * Safely calls Next.js revalidatePath without throwing when invoked outside
 * a Next.js runtime (e.g. Vitest integration tests or CLI scripts).
 */
export function safeRevalidatePath(path: string, type?: 'page' | 'layout') {
  try {
    revalidatePath(path, type)
  } catch {
    // No-op outside Next.js server/ISR context
  }
}

function revalidateShopRoutes(slug?: string | null, id?: string | null, previousSlug?: string | null) {
  safeRevalidatePath('/')
  safeRevalidatePath('/contact')
  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')

  if (slug) {
    safeRevalidatePath(`/shop/${slug}`)
  }
  if (id) {
    safeRevalidatePath(`/shop/${id}`)
  }
  if (previousSlug && previousSlug !== slug) {
    safeRevalidatePath(`/shop/${previousSlug}`)
  }
}

function revalidateBusinessSlugRoutes(slug?: string | null) {
  if (!slug) return
  safeRevalidatePath(`/${slug}`)
  safeRevalidatePath(`/embed/${slug}`)
  safeRevalidatePath(`/${slug}/feedback`)
}

export const revalidateProductAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  revalidateShopRoutes(doc?.slug, doc?.id, previousDoc?.slug)
  return doc
}

export const revalidateProductAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  revalidateShopRoutes(doc?.slug, doc?.id)
  return doc
}

export const revalidateVariantAfterChange: CollectionAfterChangeHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')
  return doc
}

export const revalidateVariantAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')
  return doc
}

export const revalidateContactAfterChange: GlobalAfterChangeHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  safeRevalidatePath('/')
  safeRevalidatePath('/contact')
  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')
  return doc
}

export const revalidateBusinessAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc

  revalidateBusinessSlugRoutes(doc?.slug)
  if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
    revalidateBusinessSlugRoutes(previousDoc.slug)
  }

  return doc
}

export const revalidateBusinessAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  revalidateBusinessSlugRoutes(doc?.slug)
  return doc
}

export const revalidateMediaAfterChange: CollectionAfterChangeHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  safeRevalidatePath('/')
  safeRevalidatePath('/contact')
  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')
  safeRevalidatePath('/[slug]', 'page')
  safeRevalidatePath('/embed/[slug]', 'page')
  return doc
}

export const revalidateMediaAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc
  safeRevalidatePath('/')
  safeRevalidatePath('/contact')
  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')
  safeRevalidatePath('/[slug]', 'page')
  safeRevalidatePath('/embed/[slug]', 'page')
  return doc
}
