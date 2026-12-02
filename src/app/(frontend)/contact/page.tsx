import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/landing/Header'
import { Footer } from '@/components/landing/Footer'
import { FloatingWhatsAppSupport } from '@/components/landing/FloatingWhatsAppSupport'
import { getContactSettings, formatWhatsAppUrl } from '@/lib/contact'
import {
  Mail,
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Send,
  Building2,
} from 'lucide-react'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Contact Us — ReviewNest Support & Inquiries',
  description:
    'Contact the ReviewNest team via WhatsApp, email, phone, or visit our office. We are here to help you setup your branded review destinations.',
}

export default async function ContactPage() {
  const contact = await getContactSettings()

  const email = contact?.email || 'support@reviewnest.com'
  const phone = contact?.phone || '+1 (555) 234-5678'
  const whatsappUrl = formatWhatsAppUrl(contact?.whatsapp) || 'https://wa.me/15552345678'
  const whatsappDisplay = contact?.whatsapp || '+1 (555) 234-5678'
  const address =
    contact?.address?.formatted ||
    [
      contact?.address?.street,
      contact?.address?.city,
      contact?.address?.state,
      contact?.address?.country,
    ]
      .filter(Boolean)
      .join(', ') ||
    '123 Business Avenue, Suite 400, San Francisco, CA 94107'
  const mapsUrl = contact?.address?.googleMapsUrl
  const hours = contact?.supportHours || 'Monday – Friday, 9:00 AM – 6:00 PM EST'

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      {/* 1. Navigation Header */}
      <Header skipAuth />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="border-b border-neutral-200/80 bg-neutral-50/60 py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                <Sparkles className="h-3.5 w-3.5" />
                Global Contact &amp; Support
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl">
                We&apos;re here to help
              </h1>
              <p className="mt-4 text-base leading-relaxed text-neutral-600 sm:text-lg">
                Have questions about our review platform, NFC hardware standees, or custom agency
                integrations? Reach out through any of our direct channels below.
              </p>
            </div>
          </div>
        </section>

        {/* Channels Grid Section */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. WhatsApp Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                    <MessageCircle className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-neutral-900">WhatsApp Chat</h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    Direct instant messaging for quick orders &amp; support.
                  </p>
                  <p className="mt-3 text-sm font-semibold text-emerald-700 truncate">
                    {whatsappDisplay}
                  </p>
                </div>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  <span>Chat on WhatsApp</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* 2. Email Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                    <Mail className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-neutral-900">Email Support</h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    Send us your detailed inquiry or onboarding requests.
                  </p>
                  <p className="mt-3 text-sm font-semibold text-indigo-700 truncate">
                    {email}
                  </p>
                </div>
                <a
                  href={`mailto:${email}`}
                  className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
                >
                  <span>Send an Email</span>
                  <ArrowRight className="h-3 w-3" />
                </a>
              </div>

              {/* 3. Phone Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-900 text-white shadow-xs">
                    <Phone className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-neutral-900">Phone Support</h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    Speak directly with our team during operating hours.
                  </p>
                  <p className="mt-3 text-sm font-semibold text-neutral-900 truncate">
                    {phone}
                  </p>
                </div>
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 shadow-xs hover:bg-neutral-50 transition-colors"
                >
                  <span>Call Us Directly</span>
                  <ArrowRight className="h-3 w-3" />
                </a>
              </div>

              {/* 4. Address Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-neutral-900">Office Location</h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    Mailing address and corporate headquarters.
                  </p>
                  <p className="mt-3 text-xs text-neutral-700 line-clamp-2 leading-relaxed">
                    {address}
                  </p>
                </div>
                {mapsUrl ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 shadow-xs hover:bg-neutral-50"
                  >
                    <span>View on Maps</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <div className="mt-6 inline-flex items-center justify-center rounded-xl bg-neutral-100 px-4 py-2.5 text-xs font-medium text-neutral-500">
                    <span>Office Headquarters</span>
                  </div>
                )}
              </div>
            </div>

            {/* Support Hours Banner */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-neutral-200/80 bg-neutral-50/80 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs text-indigo-600">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Business &amp; Support Hours</h4>
                  <p className="text-xs text-neutral-600">{hours}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-medium text-neutral-700">Live Support Available</span>
              </div>
            </div>

            {/* Quick Contact Message Form */}
            <div className="mt-14 overflow-hidden rounded-2xl border border-neutral-200/90 bg-white p-8 shadow-xs sm:p-12">
              <div className="mx-auto max-w-2xl text-center">
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                  Send a Direct Message
                </h2>
                <p className="mt-2 text-sm text-neutral-600">
                  Fill out the form below and our team will get back to you at{' '}
                  <strong className="text-neutral-900">{email}</strong> within 24 hours.
                </p>
              </div>

              <form className="mx-auto mt-8 max-w-xl space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Jane Doe"
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="jane@example.com"
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700">
                    Phone / WhatsApp Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="+1 (555) 000-0000"
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700">
                    Subject / Topic
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Inquiry about NFC standees or review software"
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Tell us about your business, how many review locations you manage, or what you need assistance with..."
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Message</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Global Contact Info */}
      <Footer contactSettings={contact} />

      {/* Floating WhatsApp Support */}
      <FloatingWhatsAppSupport contactSettings={contact} />
    </div>
  )
}
