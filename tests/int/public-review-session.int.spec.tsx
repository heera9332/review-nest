import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import React from 'react'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import {
  PublicReviewView,
  type PublicBusinessData,
} from '@/components/public-review/PublicReviewView'

describe('PublicReviewView Session, Streaming & Regenerate', () => {
  const mockBusiness: PublicBusinessData = {
    id: 'test-biz-123',
    name: 'Sample Cafe',
    slug: 'sample-cafe',
    googleReviewUrl: 'https://search.google.com/local/writereview?placeid=123',
    savedReviews: [
      { id: 'rev-1', locale: 'en', review: 'Review Number 1: Amazing coffee!' },
      { id: 'rev-2', locale: 'en', review: 'Review Number 2: Great friendly staff!' },
      { id: 'rev-3', locale: 'en', review: 'Review Number 3: Loved the cozy atmosphere!' },
    ],
  }

  beforeEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanup()
    sessionStorage.clear()
  })

  it('renders a Regenerate Review button whenever saved reviews exist and hides it when none exist', () => {
    const { unmount } = render(<PublicReviewView business={mockBusiness} />)
    expect(screen.getByRole('button', { name: /Regenerate review/i })).toBeDefined()
    unmount()

    const { unmount: unmountSingle } = render(
      <PublicReviewView
        business={{
          ...mockBusiness,
          savedReviews: [mockBusiness.savedReviews![0]],
        }}
      />,
    )
    expect(screen.getByRole('button', { name: /Regenerate review/i })).toBeDefined()
    unmountSingle()

    render(
      <PublicReviewView
        business={{
          ...mockBusiness,
          savedReviews: [],
        }}
      />,
    )
    expect(screen.queryByRole('button', { name: /Regenerate review/i })).toBeNull()
  })

  it('streams text into Your Review Notes like an LLM and shuffles on Regenerate', () => {
    vi.useFakeTimers()
    try {
      render(<PublicReviewView business={mockBusiness} initialPromptIndex={0} />)

      const fullFirst = mockBusiness.savedReviews![0].review
      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement

      // Starts empty and streams progressively into Your Review Notes
      expect(textarea.value).not.toBe(fullFirst)

      act(() => {
        vi.advanceTimersByTime(120)
      })
      const midText = textarea.value
      expect(midText.length).toBeGreaterThan(0)
      expect(midText.length).toBeLessThan(fullFirst.length)
      expect(fullFirst.startsWith(midText)).toBe(true)

      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(textarea.value).toBe(fullFirst)

      // Clicking Regenerate switches to a different unseen review and streams it again
      const regenerateButton = screen.getByRole('button', { name: /Regenerate review/i })
      fireEvent.click(regenerateButton)

      expect(textarea.value).not.toBe(fullFirst)
      act(() => {
        vi.advanceTimersByTime(120)
      })
      const secondMid = textarea.value
      expect(secondMid.length).toBeGreaterThan(0)

      act(() => {
        vi.advanceTimersByTime(3000)
      })
      const secondReview = textarea.value
      expect(secondReview).not.toBe(fullFirst)
      expect(secondReview.startsWith(secondMid)).toBe(true)

      // Third click picks the remaining unseen review
      fireEvent.click(regenerateButton)
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      const thirdReview = textarea.value
      expect([fullFirst, secondReview]).not.toContain(thirdReview)

      // Fourth click resets the cycle and still picks a different review than the current one
      fireEvent.click(regenerateButton)
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      const fourthReview = textarea.value
      expect(fourthReview).not.toBe(thirdReview)
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops streaming if user edits Your Review Notes manually and copies full text if clicked mid-stream', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    vi.useFakeTimers()
    try {
      render(<PublicReviewView business={mockBusiness} initialPromptIndex={0} />)
      const fullFirst = mockBusiness.savedReviews![0].review
      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement

      act(() => {
        vi.advanceTimersByTime(120)
      })
      expect(textarea.value.length).toBeLessThan(fullFirst.length)

      // Clicking Copy Text mid-stream copies full review and completes the textarea
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Copy Text/i }))
      })
      expect(writeText).toHaveBeenCalledWith(fullFirst)
      expect(textarea.value).toBe(fullFirst)

      // Regenerate and edit mid-stream: manual text must not be overwritten
      fireEvent.click(screen.getByRole('button', { name: /Regenerate review/i }))
      act(() => {
        vi.advanceTimersByTime(100)
      })
      fireEvent.change(textarea, { target: { value: 'My custom review!' } })
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(textarea.value).toBe('My custom review!')
    } finally {
      vi.useRealTimers()
    }
  })

  it('picks a random review on first visit and records it in sessionStorage', () => {
    render(<PublicReviewView business={mockBusiness} />)

    const sessionKey = `rn_seen_prompts_${mockBusiness.id}_en`
    const stored = sessionStorage.getItem(sessionKey)
    expect(stored).toBeDefined()
    expect(stored).not.toBeNull()

    const seenIds = JSON.parse(stored!)
    expect(seenIds.length).toBe(1)
    expect(['rev-1', 'rev-2', 'rev-3']).toContain(seenIds[0])
  })

  it('picks non-repeating reviews on subsequent reloads across the session', () => {
    // Visit 1
    const { unmount: unmount1 } = render(<PublicReviewView business={mockBusiness} />)
    const sessionKey = `rn_seen_prompts_${mockBusiness.id}_en`
    let seen = JSON.parse(sessionStorage.getItem(sessionKey)!)
    expect(seen.length).toBe(1)
    const firstPicked = seen[0]
    unmount1()

    // Visit 2 (reload)
    const { unmount: unmount2 } = render(<PublicReviewView business={mockBusiness} />)
    seen = JSON.parse(sessionStorage.getItem(sessionKey)!)
    expect(seen.length).toBe(2)
    const secondPicked = seen[1]
    expect(secondPicked).not.toBe(firstPicked)
    unmount2()

    // Visit 3 (reload)
    const { unmount: unmount3 } = render(<PublicReviewView business={mockBusiness} />)
    seen = JSON.parse(sessionStorage.getItem(sessionKey)!)
    expect(seen.length).toBe(3)
    const thirdPicked = seen[2]
    expect([firstPicked, secondPicked]).not.toContain(thirdPicked)
    unmount3()

    // Visit 4 (cycle resets after all reviews have been shown)
    render(<PublicReviewView business={mockBusiness} />)
    seen = JSON.parse(sessionStorage.getItem(sessionKey)!)
    expect(seen.length).toBe(1)
  })

  it('streams initialPromptIndex from server into Your Review Notes and registers it in session', () => {
    vi.useFakeTimers()
    try {
      // Render with initialPromptIndex 1 ('rev-2')
      render(<PublicReviewView business={mockBusiness} initialPromptIndex={1} />)

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(textarea.value).toBe('Review Number 2: Great friendly staff!')

      // Verify session storage and cookie are populated with rev-2
      const sessionKey = `rn_seen_prompts_${mockBusiness.id}_en`
      const stored = sessionStorage.getItem(sessionKey)
      expect(stored).toBeDefined()
      const seen = JSON.parse(stored!)
      expect(seen).toContain('rev-2')
      expect(document.cookie).toContain(sessionKey)
    } finally {
      vi.useRealTimers()
    }
  })

  it('fills 0 stars by default and keeps internal feedback form hidden until user selects < 4 stars', () => {
    render(<PublicReviewView business={mockBusiness} />)

    const starButtons = [1, 2, 3, 4, 5].map((star) =>
      screen.getByRole('button', { name: `Rate ${star} stars` }),
    )

    // All 5 stars are unfilled by default
    for (let i = 0; i < 5; i++) {
      expect(starButtons[i].querySelector('svg')?.getAttribute('class')).toContain('fill-neutral-200')
    }

    // Internal feedback form is hidden by default; Google review CTA is shown
    expect(screen.queryByRole('button', { name: /Submit Private Feedback/i })).toBeNull()
    expect(screen.getByRole('button', { name: /Review Us on Google/i })).toBeDefined()

    // Clicking star 1 shows the internal feedback form
    fireEvent.click(starButtons[0])
    expect(screen.getByRole('button', { name: /Submit Private Feedback/i })).toBeDefined()
    expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()

    // Clicking star 4 switches back to the Google review flow
    fireEvent.click(starButtons[3])
    expect(screen.queryByRole('button', { name: /Submit Private Feedback/i })).toBeNull()
    expect(screen.getByRole('button', { name: /Review Us on Google/i })).toBeDefined()

    // Clicking star 3 shows the internal feedback form again
    fireEvent.click(starButtons[2])
    expect(screen.getByRole('button', { name: /Submit Private Feedback/i })).toBeDefined()
    expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()

    // Clicking star 5 hides the internal feedback form again
    fireEvent.click(starButtons[4])
    expect(screen.queryByRole('button', { name: /Submit Private Feedback/i })).toBeNull()
    expect(screen.getByRole('button', { name: /Review Us on Google/i })).toBeDefined()
  })

  it('shows internal feedback form immediately when explicit initialRating < 4 is passed', () => {
    render(<PublicReviewView business={mockBusiness} initialRating={3} />)

    expect(screen.getByRole('button', { name: /Submit Private Feedback/i })).toBeDefined()
    expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()
  })

  it('sends active reviewId and reviewText on Review Us on Google click, keeps text visible, skips consumed review on regenerate, and hides regenerate after consuming last review', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    const openMock = vi.fn()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('open', openMock)
    Object.assign(navigator, { clipboard: { writeText }, sendBeacon: undefined })

    vi.useFakeTimers()
    try {
      render(
        <PublicReviewView
          business={{
            ...mockBusiness,
            savedReviews: [
              { id: 'rev-1', locale: 'en', review: 'Review Number 1: Amazing coffee!' },
              { id: 'rev-2', locale: 'en', review: 'Review Number 2: Great friendly staff!' },
            ],
          }}
          initialPromptIndex={0}
        />,
      )

      act(() => {
        vi.advanceTimersByTime(3000)
      })

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
      expect(textarea.value).toBe('Review Number 1: Amazing coffee!')

      // Click "Review Us on Google"
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Review Us on Google/i }))
      })

      const googleClickCalls = fetchMock.mock.calls.filter(([url, opts]) => {
        if (url !== '/api/track') return false
        const body = JSON.parse(opts.body)
        return body.event === 'google_click'
      })
      expect(googleClickCalls).toHaveLength(1)
      const firstPayload = JSON.parse(googleClickCalls[0][1].body)
      expect(firstPayload.reviewId).toBe('rev-1')
      expect(firstPayload.reviewText).toBe('Review Number 1: Amazing coffee!')
      expect(firstPayload.locale).toBe('en')

      // Textarea keeps the copied review visible
      expect(textarea.value).toBe('Review Number 1: Amazing coffee!')

      // Double-clicking does not re-send the already consumed reviewId
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Review Us on Google/i }))
      })
      const googleClickCallsAfterDouble = fetchMock.mock.calls.filter(([url, opts]) => {
        if (url !== '/api/track') return false
        const body = JSON.parse(opts.body)
        return body.event === 'google_click'
      })
      expect(googleClickCallsAfterDouble).toHaveLength(2)
      const secondClickPayload = JSON.parse(googleClickCallsAfterDouble[1][1].body)
      expect(secondClickPayload.reviewId).toBeUndefined()
      expect(secondClickPayload.reviewText).toBeUndefined()

      // Clicking Regenerate moves to the remaining unconsumed review (rev-2)
      fireEvent.click(screen.getByRole('button', { name: /Regenerate review/i }))
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(textarea.value).toBe('Review Number 2: Great friendly staff!')

      // Consuming rev-2 deletes it and hides the Regenerate Review button
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Review Us on Google/i }))
      })
      const finalGoogleCalls = fetchMock.mock.calls.filter(([url, opts]) => {
        if (url !== '/api/track') return false
        const body = JSON.parse(opts.body)
        return body.event === 'google_click'
      })
      expect(finalGoogleCalls).toHaveLength(3)
      const lastPayload = JSON.parse(finalGoogleCalls[2][1].body)
      expect(lastPayload.reviewId).toBe('rev-2')
      expect(lastPayload.reviewText).toBe('Review Number 2: Great friendly staff!')
      expect(screen.queryByRole('button', { name: /Regenerate review/i })).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('disables Google Review and shows recharge/contact message when all saved reviews are used', () => {
    render(
      <PublicReviewView
        business={{
          ...mockBusiness,
          savedReviews: [],
        }}
        supportContact={{
          whatsapp: '+919876543210',
          email: 'support@reviewnest.com',
          phone: '+919876543210',
        }}
      />,
    )

    // Google Review flow is disabled
    expect(screen.queryByRole('button', { name: /Review Us on Google/i })).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('button', { name: /Regenerate review/i })).toBeNull()

    // Recharge / contact message is displayed with company contact links
    expect(screen.getByText(/Review credits exhausted/i)).toBeDefined()
    expect(screen.getByText(/recharge or add more credits/i)).toBeDefined()
    const whatsappLink = screen.getByRole('link', { name: /Recharge via WhatsApp/i })
    expect(whatsappLink.getAttribute('href')).toContain('wa.me/919876543210')
    expect(whatsappLink.getAttribute('href')).toContain(encodeURIComponent(mockBusiness.slug))
    expect(screen.getByRole('link', { name: /Email Support/i }).getAttribute('href')).toContain(
      'mailto:support@reviewnest.com',
    )
    expect(screen.getByRole('link', { name: /Call Support/i }).getAttribute('href')).toBe(
      'tel:+919876543210',
    )
    expect(screen.getByRole('link', { name: /Contact Company/i }).getAttribute('href')).toBe(
      '/contact',
    )

    // Internal private feedback (< 4 stars) still works
    fireEvent.click(screen.getByRole('button', { name: 'Rate 2 stars' }))
    expect(screen.getByRole('button', { name: /Submit Private Feedback/i })).toBeDefined()
  })
})
