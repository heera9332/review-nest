/**
 * Pure client-safe contact & WhatsApp utility helpers.
 * Note: Keep this file free of any server-only dependencies (e.g. payload, config, fs, child_process).
 */

/**
 * Formats a WhatsApp number or link into a valid wa.me URL.
 */
export function formatWhatsAppUrl(whatsapp?: string | null): string | null {
  if (!whatsapp) return null
  const trimmed = whatsapp.trim()
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed.replace(/\/+$/, '')
  }
  if (trimmed.startsWith('wa.me/')) {
    return `https://${trimmed.replace(/\/+$/, '')}`
  }
  // Strip all non-digit characters
  const cleanNumber = trimmed.replace(/\D/g, '')
  if (!cleanNumber) return null

  // If standard 10-digit Indian mobile number (starting with 6, 7, 8, or 9), prepend 91 for wa.me
  const fullNumber =
    cleanNumber.length === 10 && /^[6-9]/.test(cleanNumber)
      ? `91${cleanNumber}`
      : cleanNumber

  return `https://wa.me/${fullNumber}`
}

export interface AllowedWhatsAppOrderNumber {
  number?: string | null
  id?: string | null
}

/**
 * Validates and sanitizes a candidate shared-by WhatsApp referral number against
 * the configured allowed numbers list in ContactSettings.
 *
 * Security:
 * - Rejects any string containing malicious HTML/script characters (< > " ' ` \ / ;) or javascript: URIs.
 * - Enforces digit extraction and standard length constraints.
 * - Performs strict whitelist matching against contactSettings.whatsappOrderNumber.
 * - Returns default fallback if unprovided, invalid, or not in the allowed team whitelist.
 */
export function resolveValidSharedByNumber({
  candidate,
  allowedList,
  defaultFallback,
}: {
  candidate?: string | string[] | null
  allowedList?: AllowedWhatsAppOrderNumber[] | null
  defaultFallback?: string | null
}): string | null {
  if (!candidate) {
    return defaultFallback || null
  }

  const raw = Array.isArray(candidate) ? candidate[0] : candidate
  if (typeof raw !== 'string') {
    return defaultFallback || null
  }

  const trimmed = raw.trim()
  if (!trimmed) {
    return defaultFallback || null
  }

  // Cross-Site Scripting (XSS) & injection prevention: reject any suspicious non-phone characters
  if (/[<>"'`\\;\/]/i.test(trimmed) || /javascript:/i.test(trimmed)) {
    return defaultFallback || null
  }

  // Extract digits only
  const candidateDigits = trimmed.replace(/\D/g, '')
  if (candidateDigits.length < 7 || candidateDigits.length > 15) {
    return defaultFallback || null
  }

  // Whitelist verification: must match one of the team numbers configured in whatsappOrderNumber
  if (Array.isArray(allowedList) && allowedList.length > 0) {
    const matched = allowedList.find((item) => {
      if (!item || !item.number) return false
      const allowedDigits = item.number.replace(/\D/g, '')
      if (!allowedDigits) return false

      // Exact match
      if (candidateDigits === allowedDigits) return true

      // Local 10-digit match (e.g. 8085589371 vs 918085589371)
      if (
        candidateDigits.length >= 10 &&
        allowedDigits.length >= 10 &&
        candidateDigits.slice(-10) === allowedDigits.slice(-10)
      ) {
        return true
      }

      return false
    })

    if (matched?.number) {
      // Return safe, sanitized number from the whitelist
      return matched.number.trim()
    }
  }

  // Candidate is not in the allowed internal team list
  return defaultFallback || null
}

/**
 * Builds a WhatsApp order inquiry URL with pre-filled product details.
 */
export function buildProductWhatsAppOrderUrl({
  whatsapp,
  productTitle,
  priceFormatted,
  sku,
  quantity = 1,
  productUrl,
  note,
}: {
  whatsapp?: string | null
  productTitle: string
  priceFormatted: string
  sku?: string | null
  quantity?: number
  productUrl?: string
  note?: string
}): string {
  const fallbackNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    process.env.WHATSAPP_NUMBER ||
    '15552345678'
  const baseUrl = formatWhatsAppUrl(whatsapp) || `https://wa.me/${fallbackNumber}`

  const lines = [
    `*🛍️ New Order Inquiry — ReviewNest Store*`,
    '',
    `*Product:* ${productTitle}`,
    sku ? `*SKU:* ${sku}` : null,
    `*Quantity:* ${quantity}`,
    `*Price:* ${priceFormatted}`,
    productUrl ? `*Page:* ${productUrl}` : null,
    note ? `*Customer Note / Details:* ${note}` : null,
    '',
    `Hello ReviewNest! I would like to place an order for this item. Please share payment and delivery details.`,
  ].filter((line): line is string => line !== null && line !== undefined)

  const separator = baseUrl.includes('?') ? '&' : '?'
  return `${baseUrl}${separator}text=${encodeURIComponent(lines.join('\n'))}`
}

/**
 * Resolves the best available WhatsApp contact from global ContactSettings,
 * prioritizing the dedicated WhatsApp field, then team WhatsApp order numbers, then phone.
 */
export function resolveSupportWhatsApp(contactSettings?: {
  whatsapp?: string | null
  whatsappOrderNumber?: AllowedWhatsAppOrderNumber[] | null
  phone?: string | null
} | null): string | null {
  const candidates = [
    contactSettings?.whatsapp,
    contactSettings?.whatsappOrderNumber?.[0]?.number,
    contactSettings?.phone,
  ]

  for (const candidate of candidates) {
    if (formatWhatsAppUrl(candidate)) {
      return candidate!
    }
  }

  return null
}

/**
 * Builds a general WhatsApp support URL with an optional pre-filled greeting message.
 */
export function buildWhatsAppSupportUrl({
  whatsapp,
  message = 'Hello ReviewNest Support! I have a question and need assistance.',
}: {
  whatsapp?: string | null
  message?: string
} = {}): string {
  const fallbackNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    process.env.WHATSAPP_NUMBER ||
    '15552345678'
  const baseUrl = formatWhatsAppUrl(whatsapp) || `https://wa.me/${fallbackNumber}`

  const trimmedMessage = message.trim()
  if (!trimmedMessage) {
    return baseUrl
  }

  const separator = baseUrl.includes('?') ? '&' : '?'
  return `${baseUrl}${separator}text=${encodeURIComponent(trimmedMessage)}`
}
