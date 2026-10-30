import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  getSiteUrl,
  getPublicDisplayHost,
  getPublicBusinessUrl,
  getPublicEmbedUrl,
  getGoogleReviewDestinationUrl,
} from '@/lib/site-url'

describe('site-url helper', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('generates public business and embed URLs for development localhost', () => {
    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'development'
    process.env.NEXT_PUBLIC_SERVER_URL = 'http://localhost:3000'

    expect(getSiteUrl()).toBe('http://localhost:3000')
    expect(getPublicDisplayHost()).toBe('localhost:3000')
    expect(getPublicBusinessUrl('acme-coffee')).toBe('http://localhost:3000/acme-coffee')
    expect(getPublicEmbedUrl('acme-coffee')).toBe('http://localhost:3000/embed/acme-coffee')
  })

  it('generates public business and embed URLs for production reviewnest.com', () => {
    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'production'
    delete process.env.NEXT_PUBLIC_SITE_URL
    delete process.env.NEXT_PUBLIC_SERVER_URL

    expect(getSiteUrl()).toBe('https://reviewnest.com')
    expect(getPublicDisplayHost()).toBe('reviewnest.com')
    expect(getPublicBusinessUrl('acme-coffee')).toBe('https://reviewnest.com/acme-coffee')
    expect(getPublicEmbedUrl('acme-coffee')).toBe('https://reviewnest.com/embed/acme-coffee')
  })

  it('correctly resolves Google review destination URLs and Place IDs', () => {
    expect(getGoogleReviewDestinationUrl('https://g.page/r/sample/review')).toBe(
      'https://g.page/r/sample/review'
    )
    expect(getGoogleReviewDestinationUrl('ChIJN1t_tDeuEmsRUsoyG83frY4')).toBe(
      'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4'
    )
    expect(
      getGoogleReviewDestinationUrl('ChIJN1t_tDeuEmsRUsoyG83frY4', 'Great service!')
    ).toContain('review=Great+service%21')
    expect(getGoogleReviewDestinationUrl('')).toBe('#')
  })
})
