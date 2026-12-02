import { describe, it, expect, vi, beforeEach } from 'vitest'

const { revalidatePathMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
}))

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}))

import {
  revalidateProductAfterChange,
  revalidateProductAfterDelete,
  revalidateVariantAfterChange,
  revalidateVariantAfterDelete,
  revalidateContactAfterChange,
  revalidateBusinessAfterChange,
  revalidateBusinessAfterDelete,
  revalidateMediaAfterChange,
  revalidateMediaAfterDelete,
} from '@/lib/revalidate'

function makeHookArgs(overrides: Record<string, unknown> = {}) {
  return {
    doc: {},
    previousDoc: {},
    req: { context: {} },
    ...overrides,
  } as any
}

describe('On-demand ISR/SSR revalidation hooks', () => {
  beforeEach(() => {
    revalidatePathMock.mockReset()
  })

  it('revalidates home, contact, shop, and product slug paths on product change & delete', () => {
    revalidateProductAfterChange(
      makeHookArgs({
        doc: { id: 'prod-1', slug: 'new-slug' },
        previousDoc: { id: 'prod-1', slug: 'old-slug' },
      }),
    )

    expect(revalidatePathMock).toHaveBeenCalledWith('/', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/contact', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/[slug]', 'page')
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/new-slug', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/prod-1', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/old-slug', undefined)

    revalidatePathMock.mockReset()
    revalidateProductAfterDelete(makeHookArgs({ doc: { id: 'prod-2', slug: 'deleted-slug' } }))
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/deleted-slug', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/prod-2', undefined)
  })

  it('revalidates shop routes on variant change & delete', () => {
    revalidateVariantAfterChange(makeHookArgs({ doc: { id: 'var-1' } }))
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/[slug]', 'page')

    revalidatePathMock.mockReset()
    revalidateVariantAfterDelete(makeHookArgs({ doc: { id: 'var-1' } }))
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/[slug]', 'page')
  })

  it('revalidates public pages and shop when ContactSettings updates', () => {
    revalidateContactAfterChange(makeHookArgs({ doc: { email: 'hi@reviewnest.com' } }))

    expect(revalidatePathMock).toHaveBeenCalledWith('/', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/contact', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/[slug]', 'page')
  })

  it('revalidates business public, embed, and feedback routes on business change & delete', () => {
    revalidateBusinessAfterChange(
      makeHookArgs({
        doc: { slug: 'acme-new' },
        previousDoc: { slug: 'acme-old' },
      }),
    )

    expect(revalidatePathMock).toHaveBeenCalledWith('/acme-new', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/embed/acme-new', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/acme-new/feedback', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/acme-old', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/embed/acme-old', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/acme-old/feedback', undefined)

    revalidatePathMock.mockReset()
    revalidateBusinessAfterDelete(makeHookArgs({ doc: { slug: 'acme-gone' } }))
    expect(revalidatePathMock).toHaveBeenCalledWith('/acme-gone', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/embed/acme-gone', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/acme-gone/feedback', undefined)
  })

  it('revalidates pages and dynamic routes when Media changes or is deleted', () => {
    revalidateMediaAfterChange(makeHookArgs({ doc: { id: 'media-1' } }))
    expect(revalidatePathMock).toHaveBeenCalledWith('/', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/contact', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop/[slug]', 'page')
    expect(revalidatePathMock).toHaveBeenCalledWith('/[slug]', 'page')
    expect(revalidatePathMock).toHaveBeenCalledWith('/embed/[slug]', 'page')

    revalidatePathMock.mockReset()
    revalidateMediaAfterDelete(makeHookArgs({ doc: { id: 'media-1' } }))
    expect(revalidatePathMock).toHaveBeenCalledWith('/shop', undefined)
  })

  it('skips revalidation when req.context.disableRevalidate is true', () => {
    const ctxArgs = (extra: Record<string, unknown>) =>
      makeHookArgs({ req: { context: { disableRevalidate: true } }, ...extra })

    revalidateProductAfterChange(ctxArgs({ doc: { id: '1', slug: 's' } }))
    revalidateProductAfterDelete(ctxArgs({ doc: { id: '1', slug: 's' } }))
    revalidateVariantAfterChange(ctxArgs({ doc: { id: '1' } }))
    revalidateVariantAfterDelete(ctxArgs({ doc: { id: '1' } }))
    revalidateContactAfterChange(ctxArgs({ doc: {} }))
    revalidateBusinessAfterChange(ctxArgs({ doc: { slug: 'b' } }))
    revalidateBusinessAfterDelete(ctxArgs({ doc: { slug: 'b' } }))
    revalidateMediaAfterChange(ctxArgs({ doc: { id: 'm' } }))
    revalidateMediaAfterDelete(ctxArgs({ doc: { id: 'm' } }))

    expect(revalidatePathMock).not.toHaveBeenCalled()
  })
})
