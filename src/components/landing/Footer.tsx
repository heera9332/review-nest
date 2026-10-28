import React from 'react'
import Link from 'next/link'
import { Logo } from './Logo'

export function Footer() {
  const currentYear = 2026

  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link href="/" className="inline-block" aria-label="ReviewNest Home">
              <Logo />
            </Link>
            <p className="mt-3.5 max-w-sm text-sm text-neutral-500 leading-relaxed">
              ReviewNest is a minimalist multi-tenant SaaS platform helping businesses create branded review destinations and collect genuine customer feedback effortlessly.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
              <span>All Systems Operational</span>
            </div>
          </div>

          {/* Links Column 1: Product */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Product
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
              <li>
                <a href="#features" className="hover:text-neutral-900 transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-neutral-900 transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#product-preview" className="hover:text-neutral-900 transition-colors">
                  Product Preview
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-neutral-900 transition-colors">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-neutral-900 transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Links Column 2: Platform & Access */}
          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
              <li>
                <Link href="/login" className="hover:text-neutral-900 transition-colors">
                  Vendor Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-neutral-900 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-neutral-900 transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <a href="#features" className="hover:text-neutral-900 transition-colors">
                  Integrations
                </a>
              </li>
            </ul>
          </div>

          {/* Links Column 3: Legal & Contact */}
          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Legal &amp; Trust
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
              <li>
                <Link href="/contact" className="hover:text-neutral-900 transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-neutral-900 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-neutral-900 transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright & attribution */}
        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between border-t border-neutral-100 pt-8 text-xs text-neutral-500">
          <p>© {currentYear} ReviewNest. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">
            Engineered for reliability, multi-tenancy, and review conversion.
          </p>
        </div>
      </div>
    </footer>
  )
}
