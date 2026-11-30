import { getPayload } from 'payload'
import config from '@/payload.config'
import type { ContactSetting } from '@/payload-types'

// Re-export pure client-safe helpers
export {
  formatWhatsAppUrl,
  buildProductWhatsAppOrderUrl,
  buildWhatsAppSupportUrl,
  resolveSupportWhatsApp,
  resolveValidSharedByNumber,
} from './contact-utils'
export type { AllowedWhatsAppOrderNumber } from './contact-utils'

/**
 * Server-side helper to fetch global contact settings from Payload CMS.
 * Re-usable in server layouts, pages, and API endpoints.
 * Note: DO NOT import this file into Client Components ('use client').
 * Use '@/lib/contact-utils' instead for client-safe helpers.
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

