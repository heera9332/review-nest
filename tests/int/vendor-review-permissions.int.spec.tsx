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

  it('allows employee (isAdmin=true, canVerify=false) to manage review prompts and bulk reviews without verification controls', () => {
    const { container } = render(
      <BusinessPageForm isEditing={false} isAdmin={true} canVerify={false} />,
    )

    expect(screen.getByText(/4\. Review Prompts/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Add Review/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Bulk Import \/ Save/i })).toBeTruthy()
    expect(screen.getByText(/Verification can only be done by admin/i)).toBeTruthy()
    expect(container.querySelector('input[type="checkbox"].sr-only.peer')).toBeNull()

    cleanup()

    const mockBusiness = {
      id: 'biz-1',
      name: 'Acme Cafe',
      slug: 'acme-cafe',
      status: 'active',
      isVerified: false,
    }
    const mockStats = {
      totalViews: 0,
      totalGoogleClicks: 0,
      totalQrScans: 0,
      totalBusinesses: 1,
      activeCount: 1,
      googleConnectedCount: 0,
      avgConversionRate: 0,
    }

    const { rerender } = render(
      <BusinessesPageClient
        initialBusinesses={[mockBusiness]}
        stats={mockStats}
        isAdmin={true}
        canVerify={false}
      />,
    )
    expect(screen.getByRole('link', { name: /Bulk Reviews/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Verify$/i })).toBeNull()

    rerender(
      <BusinessesPageClient
        initialBusinesses={[mockBusiness]}
        stats={mockStats}
        isAdmin={true}
        canVerify={true}
      />,
    )
    expect(screen.getByRole('button', { name: /^Verify$/i })).toBeTruthy()
  })
})
