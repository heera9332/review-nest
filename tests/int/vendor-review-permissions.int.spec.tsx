import { describe, it, expect, vi, afterEach } from 'vitest'
import React from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import { BusinessPageForm } from '@/components/businesses/BusinessPageForm'
import { BusinessesPageClient } from '@/app/dashboard/businesses/BusinessesPageClient'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/dashboard/businesses',
  useSearchParams: () => new URLSearchParams(),
}))

describe('Admin-only review adding UI in vendor dashboard', () => {
  afterEach(() => {
    cleanup()
  })

  it('hides Review Prompts & Bulk Import controls in BusinessPageForm for vendor users', () => {
    render(<BusinessPageForm isEditing={false} isAdmin={false} />)

    expect(screen.queryByText(/4\. Review Prompts/i)).toBeNull()
    expect(screen.queryByRole('button', { name: /Add Review/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Bulk Import/i })).toBeNull()
  })

  it('shows Review Prompts & Bulk Import controls in BusinessPageForm for admin users', () => {
    render(<BusinessPageForm isEditing={false} isAdmin={true} />)

    expect(screen.getByText(/4\. Review Prompts/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Add Review/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Bulk Import \/ Save/i })).toBeTruthy()
  })

  it('hides Bulk Reviews button in BusinessesPageClient for vendor users and shows it for admin', () => {
    const { rerender } = render(
      <BusinessesPageClient initialBusinesses={[]} isAdmin={false} />,
    )
    expect(screen.queryByRole('link', { name: /Bulk Reviews/i })).toBeNull()

    rerender(<BusinessesPageClient initialBusinesses={[]} isAdmin={true} />)
    expect(screen.getByRole('link', { name: /Bulk Reviews/i })).toBeTruthy()
  })
})
