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
function safeRevalidatePath(path: string, type?: 'page' | 'layout') {
  try {
    revalidatePath(path, type)
  } catch {
    // No-op outside Next.js server/ISR context
  }
}

export const revalidateProductAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc

  safeRevalidatePath('/shop')
  if (doc?.slug) {
    safeRevalidatePath(`/shop/${doc.slug}`)
  }
  if (doc?.id) {
    safeRevalidatePath(`/shop/${doc.id}`)
  }
  if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
    safeRevalidatePath(`/shop/${previousDoc.slug}`)
  }

  return doc
}

export const revalidateProductAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc

  safeRevalidatePath('/shop')
  if (doc?.slug) {
    safeRevalidatePath(`/shop/${doc.slug}`)
  }
  if (doc?.id) {
    safeRevalidatePath(`/shop/${doc.id}`)
  }

  return doc
}

export const revalidateContactAfterChange: GlobalAfterChangeHook = ({
  doc,
  req: { context },
}) => {
  if (context?.disableRevalidate) return doc

  safeRevalidatePath('/shop')
  safeRevalidatePath('/shop/[slug]', 'page')

  return doc
}
