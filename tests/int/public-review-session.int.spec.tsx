import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import React from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import {
  PublicReviewView,
  type PublicBusinessData,
} from '@/components/public-review/PublicReviewView'

describe('PublicReviewView Session & Shuffle Removal', () => {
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

  it('does NOT render any shuffle button or next idea links', () => {
    render(<PublicReviewView business={mockBusiness} />)

    // Verify Shuffle button is completely absent
    const shuffleButton = screen.queryByRole('button', { name: /shuffle/i })
    expect(shuffleButton).toBeNull()

    // Verify 'Next idea' is not present
    expect(screen.queryByText(/next idea/i)).toBeNull()

    // Verify '(1 of 3)' counter is not present
    expect(screen.queryByText(/\(1 of 3\)/i)).toBeNull()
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

  it('renders initialPromptIndex from server directly without delay and registers it in session', () => {
    // Render with initialPromptIndex 1 ('rev-2')
    render(<PublicReviewView business={mockBusiness} initialPromptIndex={1} />)

    // Verify textarea has review 2 pre-filled immediately
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
    expect(textarea.value).toBe('Review Number 2: Great friendly staff!')

    // Verify suggestion button indicates ready in notes
    expect(screen.getByText(/Ready in your notes/i)).toBeDefined()

    // Verify session storage and cookie are populated with rev-2
    const sessionKey = `rn_seen_prompts_${mockBusiness.id}_en`
    const stored = sessionStorage.getItem(sessionKey)
    expect(stored).toBeDefined()
    const seen = JSON.parse(stored!)
    expect(seen).toContain('rev-2')
    expect(document.cookie).toContain(sessionKey)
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
})
