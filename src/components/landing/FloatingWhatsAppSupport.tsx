import React from 'react'
import type { ContactSetting } from '@/payload-types'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { buildWhatsAppSupportUrl, resolveSupportWhatsApp } from '@/lib/contact-utils'

interface FloatingWhatsAppSupportProps {
  contactSettings?: ContactSetting | null
  whatsapp?: string | null
  message?: string
}

/**
 * Floating WhatsApp support button fixed to the bottom-right corner of public website pages.
 */
export function FloatingWhatsAppSupport({
  contactSettings,
  whatsapp,
  message,
}: FloatingWhatsAppSupportProps) {
  const targetWhatsapp = whatsapp || resolveSupportWhatsApp(contactSettings)
  const href = buildWhatsAppSupportUrl({
    whatsapp: targetWhatsapp,
    message,
  })

  return (
    <div className="fixed bottom-5 right-5 z-40 sm:bottom-6 sm:right-6">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with ReviewNest support on WhatsApp"
        title="WhatsApp Support"
        className="group relative flex items-center focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none mr-3 hidden items-center gap-1.5 rounded-full border border-neutral-200/90 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 shadow-md opacity-0 translate-x-2 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:inline-flex whitespace-nowrap"
        >
          <span className="h-2 w-2 rounded-full bg-[#25D366]" />
          <span>WhatsApp Support</span>
        </span>

        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-950/20 ring-4 ring-white/90 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 group-hover:bg-[#1ebe5d] group-hover:shadow-xl group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[#25D366] group-focus-visible:ring-offset-2">
          <WhatsAppIcon className="h-7 w-7" />
        </span>
      </a>
    </div>
  )
}
