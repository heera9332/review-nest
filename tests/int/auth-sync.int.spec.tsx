import { describe, it, expect, afterEach, vi } from 'vitest'
import React from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { Navbar } from '@/components/landing/Navbar'
import { UserNav } from '@/components/user-nav'

describe('Payload Authentication Synchronization with Frontend', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders Admin Panel and Dashboard links on Navbar when user is logged in as admin', () => {
    render(
      <Navbar
        user={{
          email: 'admin@reviewnest.com',
          role: 'admin',
          name: 'Admin Tester',
        }}
      />
    )

    // Should render Admin Panel and Dashboard
    expect(screen.getByText('Admin Panel')).toBeDefined()
    expect(screen.getByText('Dashboard')).toBeDefined()

    // Should NOT show Sign In in desktop CTA
    expect(screen.queryByRole('link', { name: /^Sign In$/i })).toBeNull()
  })

  it('renders Sign In and Get Started links on Navbar when user is not logged in', () => {
    render(<Navbar user={null} />)

    // When logged out, should show Sign In
    const signInLinks = screen.getAllByRole('link', { name: /^Sign In$/i })
    expect(signInLinks.length).toBeGreaterThan(0)
    expect(screen.queryByText('Admin Panel')).toBeNull()
  })

  it('displays Admin badge and Payload Admin Panel link in UserNav for admin users', () => {
    render(
      <UserNav
        user={{
          name: 'Admin Tester',
          email: 'admin@reviewnest.com',
          role: 'admin',
        }}
      />
    )

    // Open dropdown menu
    const trigger = screen.getByRole('button', { name: /user account menu/i })
    fireEvent.click(trigger)

    // Check that admin badge and link are rendered
    expect(screen.getByText('admin')).toBeDefined()
    expect(screen.getByText('Payload Admin Panel')).toBeDefined()
  })

  it('renders Admin Panel link and employee badge for employee users', () => {
    render(
      <Navbar
        user={{
          email: 'employee@reviewnest.com',
          role: 'employee',
          name: 'Employee Tester',
        }}
      />,
    )

    expect(screen.getByText('Admin Panel')).toBeDefined()
    expect(screen.getByText('Dashboard')).toBeDefined()

    cleanup()

    render(
      <UserNav
        user={{
          name: 'Employee Tester',
          email: 'employee@reviewnest.com',
          role: 'employee',
        }}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /user account menu/i }))
    expect(screen.getByText('employee')).toBeDefined()
    expect(screen.getByText('Payload Admin Panel')).toBeDefined()
  })
})
