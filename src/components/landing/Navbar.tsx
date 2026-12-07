'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, ArrowRight, ShoppingBag, Package, ShieldCheck } from 'lucide-react'
import { Logo } from './Logo'
import { NAV_LINKS } from './data'
import { ProductsStandbyMenu } from './ProductsStandbyMenu'
import type { Product } from '@/payload-types'
import { formatProductPrice, getProductImageUrl, getProductUrl } from '@/lib/ecommerce'
import { isStaffRole } from '@/lib/roles'

export interface NavbarUser {
  email?: string
  role?: string
  name?: string
}

interface NavbarProps {
  products?: Product[]
  user?: NavbarUser | null
}

export function Navbar({ products = [], user: initialUser = null }: NavbarProps) {
  const [currentUser, setCurrentUser] = useState<NavbarUser | null>(initialUser)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileProductsOpen, setMobileProductsOpen] = useState(false)
  const [activeHash, setActiveHash] = useState<string>('')
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const isHomePage = pathname === '/'

  // Keep client session in sync with active Payload login
  useEffect(() => {
    if (!initialUser) {
      fetch('/api/users/me')
        .then((res) => res.json())
        .then((data) => {
          if (data?.user) {
            setCurrentUser({
              email: data.user.email,
              role: data.user.role,
              name: data.user.name,
            })
          }
        })
        .catch(() => {})
    } else {
      setCurrentUser(initialUser)
    }
  }, [initialUser])

  // Smooth scroll to hash anchor on page transition or direct visit
  useEffect(() => {
    const handleHashScroll = () => {
      if (typeof window !== 'undefined' && window.location.hash) {
        const id = window.location.hash.replace('#', '')
        const element = document.getElementById(id)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' })
        }
      }
    }

    if (typeof window !== 'undefined' && window.location.hash) {
      handleHashScroll()
      const timer = setTimeout(handleHashScroll, 150)
      return () => clearTimeout(timer)
    }

    window.addEventListener('hashchange', handleHashScroll)
    return () => {
      window.removeEventListener('hashchange', handleHashScroll)
    }
  }, [pathname])

  // Subtle scroll elevation & active section scroll-spy on homepage
  useEffect(() => {
    if (typeof window === 'undefined') return

    const onScroll = () => {
      setScrolled(window.scrollY > 12)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    if (!isHomePage || typeof IntersectionObserver === 'undefined') {
      return () => window.removeEventListener('scroll', onScroll)
    }

    const sectionIds = NAV_LINKS.map((l) => l.href.replace(/^\/?#/, '')).filter(Boolean)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHash(`#${entry.target.id}`)
          }
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0.05 },
    )

    sectionIds.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => {
      window.removeEventListener('scroll', onScroll)
      observer.disconnect()
    }
  }, [isHomePage])

  const getNavHref = (href: string) => {
    if (href.startsWith('#')) {
      return isHomePage ? href : `/${href}`
    }
    if (href.startsWith('/#')) {
      return isHomePage ? href.slice(1) : href
    }
    return href
  }

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    rawHref: string
  ) => {
    const isAnchor = rawHref.startsWith('#') || rawHref.startsWith('/#')
    if (isHomePage && isAnchor) {
      e.preventDefault()
      const targetHash = rawHref.startsWith('/#') ? rawHref.slice(1) : rawHref
      const id = targetHash.replace('#', '')
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
        window.history.pushState(null, '', targetHash)
      }
    }
    setMobileMenuOpen(false)
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-all duration-200 backdrop-blur-md ${
        scrolled
          ? 'border-neutral-200/90 bg-white/95 shadow-sm shadow-neutral-950/5'
          : 'border-neutral-200/70 bg-white/85'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo / Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 rounded-md"
          aria-label="ReviewNest Home"
        >
          <Logo />
        </Link>

        {/* Desktop Navigation Links + Standby Products Menu */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main Navigation">
          {NAV_LINKS.map((link) => {
            const isSectionActive = isHomePage && activeHash === link.href
            return (
              <Link
                key={link.label}
                href={getNavHref(link.href)}
                onClick={(e) => handleNavClick(e, link.href)}
                className={`relative py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 rounded ${
                  isSectionActive
                    ? 'text-indigo-600'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-indigo-600 transition-all duration-200 ${
                    isSectionActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />
              </Link>
            )
          })}

          {/* Standby Menu: Dynamic Products rendered via SSR */}
          <ProductsStandbyMenu products={products} />
        </nav>

        {/* Desktop CTA actions */}
        <div className="hidden items-center gap-3.5 md:flex">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 hover:text-indigo-600 transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-indigo-600" />
            <span>Store</span>
          </Link>
          {currentUser ? (
            <>
              {isStaffRole(currentUser.role) && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-700" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-neutral-600 transition-colors duration-150 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 rounded px-2.5 py-1.5"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="group inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                Get Started
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 md:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="border-b border-neutral-200 bg-white px-4 pt-2 pb-6 md:hidden">
          <nav className="flex flex-col space-y-3" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={getNavHref(link.href)}
                onClick={(e) => handleNavClick(e, link.href)}
                className="rounded-md px-3 py-2 text-base font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900"
              >
                {link.label}
              </Link>
            ))}

            {/* Mobile Shop Accordion / Direct Link */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3">
              <div className="flex items-center justify-between">
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-sm font-semibold text-neutral-900 hover:text-indigo-600"
                >
                  <ShoppingBag className="h-4 w-4 text-indigo-600" />
                  <span>ReviewNest Shop</span>
                </Link>
                {products.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMobileProductsOpen(!mobileProductsOpen)}
                    className="text-xs font-medium text-indigo-600 underline"
                  >
                    {mobileProductsOpen ? 'Hide' : `View (${products.length})`}
                  </button>
                )}
              </div>

              {mobileProductsOpen && products.length > 0 && (
                <div className="mt-2.5 flex flex-col gap-2 border-t border-neutral-200/60 pt-2.5">
                  {products.slice(0, 4).map((p) => {
                    const img = getProductImageUrl(p.featuredImage)
                    return (
                      <Link
                        key={p.id}
                        href={getProductUrl(p)}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg bg-white p-2 text-xs hover:bg-indigo-50/50"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-neutral-100">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img}
                              alt={p.title}
                              className="h-full w-full rounded object-cover"
                            />
                          ) : (
                            <Package className="h-4 w-4 text-neutral-400" />
                          )}
                        </div>
                        <div className="flex-1 truncate">
                          <p className="truncate font-medium text-neutral-900">{p.title}</p>
                          <p className="font-semibold text-indigo-600">
                            {formatProductPrice(p.priceInINR ?? p.priceInUSD, 'INR')}
                          </p>
                        </div>
                      </Link>
                    )
                  })}
                  <Link
                    href="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-1 text-center text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Browse full shop catalog &rarr;
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2 pt-4 border-t border-neutral-100">
              {currentUser ? (
                <>
                  {isStaffRole(currentUser.role) && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full text-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
                    >
                      Admin Panel
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-xs"
                  >
                    Go to Dashboard &rarr;
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-xs"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
