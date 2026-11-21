import { getPayload } from 'payload'
import config from '@/payload.config'
import type { ContactSetting } from '@/payload-types'

/**
 * Server-side helper to fetch global contact settings from Payload CMS.
 * Re-usable in layouts, pages, footers, headers, and contact views.
 */
export async function getContactSettings(): Promise<ContactSetting | null> {
  try {
    const payloadConfig = await config
    const payload = await getPayload({ config: payloadConfig })
    const contactSettings = await payload.findGlobal({
      slug: 'contact-settings',
    })
    return contactSettings as ContactSetting
  } catch (error) {
    console.error('[getContactSettings] Failed to fetch contact settings:', error)
    return null
  }
}

/**
 * Formats a WhatsApp number or link into a valid wa.me URL.
 */
export function formatWhatsAppUrl(whatsapp?: string | null): string | null {
  if (!whatsapp) return null
  const trimmed = whatsapp.trim()
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  // Strip all non-digit characters
  const cleanNumber = trimmed.replace(/\D/g, '')
  if (!cleanNumber) return null
  return `https://wa.me/${cleanNumber}`
}
