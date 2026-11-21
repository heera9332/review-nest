import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Navbar } from '@/components/landing/Navbar'
import { NAV_LINKS } from '@/components/landing/data'

let mockPathname = '/'

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}))

describe('Navbar links on landing vs other pages', () => {
  beforeEach(() => {
    mockPathname = '/'
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders section links targeting in-page anchors when on the home page (/)', () => {
    mockPathname = '/'
    render(<Navbar />)

    // Check desktop navigation links
    NAV_LINKS.forEach((link) => {
      const links = screen.getAllByRole('link', { name: link.label })
      expect(links.length).toBeGreaterThan(0)
      // When on home page, href should be the in-page anchor (e.g. #features)
      const expectedAnchor = link.href.startsWith('/') ? link.href.slice(1) : link.href
      expect(links[0].getAttribute('href')).toBe(expectedAnchor)
    })
  })

  it('renders section links targeting /#anchor when on another page (e.g. /shop or /contact)', () => {
    mockPathname = '/shop'
    render(<Navbar />)

    // On /shop, section links must lead back to /#section so they work from another page
    NAV_LINKS.forEach((link) => {
      const links = screen.getAllByRole('link', { name: link.label })
      expect(links.length).toBeGreaterThan(0)
      const expectedHref = link.href.startsWith('#') ? `/${link.href}` : link.href
      expect(links[0].getAttribute('href')).toBe(expectedHref)
    })
  })

  it('smoothly scrolls to target on the home page when clicked', () => {
    mockPathname = '/'
    const scrollIntoViewMock = vi.fn()
    const targetElement = document.createElement('div')
    targetElement.id = 'features'
    targetElement.scrollIntoView = scrollIntoViewMock
    document.body.appendChild(targetElement)

    const pushStateSpy = vi.spyOn(window.history, 'pushState')

    render(<Navbar />)

    const featuresLinks = screen.getAllByRole('link', { name: 'Features' })
    fireEvent.click(featuresLinks[0])

    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' })
    expect(pushStateSpy).toHaveBeenCalledWith(null, '', '#features')

    document.body.removeChild(targetElement)
  })

  it('closes mobile menu and provides proper links in mobile navigation on other pages', () => {
    mockPathname = '/contact'
    render(<Navbar />)

    // Open mobile menu
    const menuButton = screen.getByRole('button', { name: /toggle navigation menu/i })
    fireEvent.click(menuButton)

    // In mobile menu, links should also point to /#...
    const pricingLinks = screen.getAllByRole('link', { name: 'Pricing' })
    const mobilePricingLink = pricingLinks[pricingLinks.length - 1]
    expect(mobilePricingLink.getAttribute('href')).toBe('/#pricing')

    // Clicking it closes the mobile menu
    fireEvent.click(mobilePricingLink)
    // The mobile navigation container should be unmounted or closed
    expect(screen.queryByRole('navigation', { name: /mobile navigation/i })).toBeNull()
  })
})
