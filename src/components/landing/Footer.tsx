import React from 'react'
import Link from 'next/link'
import { Logo } from './Logo'
import type { ContactSetting } from '@/payload-types'
import { formatWhatsAppUrl } from '@/lib/contact-utils'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { Mail, Phone, MapPin, Clock } from 'lucide-react'

interface FooterProps {
  contactSettings?: ContactSetting | null
}

export function Footer({ contactSettings }: FooterProps) {
  const currentYear = 2026

  const email = contactSettings?.email || 'support@reviewnest.com'
  const phone = contactSettings?.phone
  const whatsappUrl = formatWhatsAppUrl(contactSettings?.whatsapp)
  const address =
    contactSettings?.address?.formatted ||
    [
      contactSettings?.address?.street,
      contactSettings?.address?.city,
      contactSettings?.address?.state,
      contactSettings?.address?.country,
    ]
      .filter(Boolean)
      .join(', ')
  const hours = contactSettings?.supportHours

  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand & Global Contact Column */}
          <div className="md:col-span-4">
            <Link href="/" className="inline-block" aria-label="ReviewNest Home">
              <Logo />
            </Link>
            <p className="mt-3.5 max-w-sm text-sm text-neutral-500 leading-relaxed">
              ReviewNest is a modern multi-tenant SaaS platform helping businesses create branded
              review destinations and collect genuine customer feedback effortlessly.
            </p>

            {/* Global Contact Info (from Global Settings) */}
            <div className="mt-5 flex flex-col gap-2.5 text-xs text-neutral-600">
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2 hover:text-indigo-600 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  <span>{email}</span>
                </a>
              )}

              {phone && (
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center gap-2 hover:text-indigo-600 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  <span>{phone}</span>
                </a>
              )}

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-emerald-600 font-medium hover:text-emerald-700 transition-colors"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-500 fill-current shrink-0" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}

              {address && (
                <div className="inline-flex items-start gap-2 text-neutral-500">
                  <MapPin className="h-3.5 w-3.5 text-neutral-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{address}</span>
                </div>
              )}

              {hours && (
                <div className="inline-flex items-center gap-2 text-neutral-500">
                  <Clock className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  <span>{hours}</span>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-neutral-500">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
              <span>All Systems Operational</span>
            </div>
          </div>

          {/* Links Column 1: Product */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Product &amp; Store
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
              <li>
                <Link href="/shop" className="hover:text-indigo-600 font-medium transition-colors">
                  Official Shop Catalog
                </Link>
              </li>
              <li>
                <Link
                  href="/track-order"
                  className="hover:text-indigo-600 font-medium transition-colors"
                >
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-neutral-900 transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-neutral-900 transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-neutral-900 transition-colors">
                  Pricing Plans
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-neutral-900 transition-colors">
                  FAQ
                </Link>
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
                <Link href="/admin" className="hover:text-neutral-900 transition-colors">
                  Admin Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Links Column 3: Legal & Contact */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Get in Touch
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
              <li>
                <Link
                  href="/contact"
                  className="hover:text-indigo-600 font-medium transition-colors"
                >
                  Contact &amp; Support Page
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
              <li>
                <Link href="/contact" className="hover:text-neutral-900 transition-colors">
                  Contact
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
