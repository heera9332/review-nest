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
  return `https://wa.me/${cleanNumber}`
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
