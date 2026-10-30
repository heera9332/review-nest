import QRCode from 'qrcode'

export interface QrOptions {
  width?: number
  margin?: number
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'
  darkColor?: string
  lightColor?: string
}

/**
 * Generates a PNG data URL for a given target URL
 */
export async function generateQrDataUrl(
  text: string,
  options?: QrOptions,
): Promise<string> {
  return QRCode.toDataURL(text, {
    width: options?.width ?? 512,
    margin: options?.margin ?? 2,
    errorCorrectionLevel: options?.errorCorrectionLevel ?? 'H',
    color: {
      dark: options?.darkColor ?? '#0f172a',
      light: options?.lightColor ?? '#ffffff',
    },
  })
}

/**
 * Generates a scalable vector SVG string for a given target URL
 */
export async function generateQrSvg(
  text: string,
  options?: QrOptions,
): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    margin: options?.margin ?? 2,
    errorCorrectionLevel: options?.errorCorrectionLevel ?? 'H',
    color: {
      dark: options?.darkColor ?? '#0f172a',
      light: options?.lightColor ?? '#ffffff',
    },
  })
}

/**
 * Initiates browser download of the QR code as a high-resolution PNG
 */
export async function downloadQrPng(
  targetUrl: string,
  filename: string,
  width: number = 1024,
): Promise<void> {
  if (typeof window === 'undefined') return
  const dataUrl = await generateQrDataUrl(targetUrl, { width, margin: 2, errorCorrectionLevel: 'H' })
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename.endsWith('.png') ? filename : `${filename}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

/**
 * Initiates browser download of the QR code as a scalable vector SVG
 */
export async function downloadQrSvg(
  targetUrl: string,
  filename: string,
): Promise<void> {
  if (typeof window === 'undefined') return
  const svgString = await generateQrSvg(targetUrl, { margin: 2, errorCorrectionLevel: 'H' })
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.svg') ? filename : `${filename}.svg`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Copies the QR code image directly to the system clipboard
 */
export async function copyQrImageToClipboard(targetUrl: string): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.clipboard?.write) return false
  try {
    const dataUrl = await generateQrDataUrl(targetUrl, { width: 800, margin: 2, errorCorrectionLevel: 'H' })
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': blob }),
    ])
    return true
  } catch (err) {
    console.warn('Failed to copy QR image to clipboard:', err)
    return false
  }
}

/**
 * Generates and downloads a printable 4x6 / A6 tabletop stand sign card (PNG)
 */
export async function downloadPrintableCard(
  businessName: string,
  targetUrl: string,
  filename: string,
): Promise<void> {
  if (typeof window === 'undefined') return

  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 1100
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 1. Background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 2. Outer border
  ctx.lineWidth = 4
  ctx.strokeStyle = '#e2e8f0'
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40)

  // 3. Header background (indigo banner)
  const grad = ctx.createLinearGradient(0, 0, canvas.width, 0)
  grad.addColorStop(0, '#4338ca')
  grad.addColorStop(1, '#6366f1')
  ctx.fillStyle = grad
  ctx.fillRect(20, 20, canvas.width - 40, 160)

  // 4. Header Stars
  ctx.fillStyle = '#fbbf24' // gold
  ctx.font = 'bold 32px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('★ ★ ★ ★ ★', canvas.width / 2, 75)

  // 5. Header Title
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 26px sans-serif'
  ctx.fillText('LEAVE US A GOOGLE REVIEW', canvas.width / 2, 125)

  // 6. Business Name
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 36px sans-serif'
  const displayName = businessName.length > 30 ? businessName.slice(0, 28) + '...' : businessName
  ctx.fillText(displayName, canvas.width / 2, 240)

  ctx.fillStyle = '#64748b'
  ctx.font = '500 18px sans-serif'
  ctx.fillText('Your feedback helps our business grow!', canvas.width / 2, 275)

  // 7. Render high-res QR code
  const qrDataUrl = await generateQrDataUrl(targetUrl, { width: 500, margin: 1, errorCorrectionLevel: 'H' })
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = reject
    img.src = qrDataUrl
  })

  // Frame around QR code
  ctx.fillStyle = '#f8fafc'
  ctx.lineWidth = 2
  ctx.strokeStyle = '#cbd5e1'
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(170, 310, 460, 460, 16)
  } else {
    ctx.rect(170, 310, 460, 460)
  }
  ctx.fill()
  ctx.stroke()

  ctx.drawImage(img, 190, 330, 420, 420)

  // 8. Instructions below QR
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText('Point your phone camera to scan', canvas.width / 2, 830)

  ctx.fillStyle = '#64748b'
  ctx.font = '16px sans-serif'
  ctx.fillText('Instant redirect to our verified Google Review destination', canvas.width / 2, 865)

  // 9. Footer divider & ReviewNest tag
  ctx.lineWidth = 1
  ctx.strokeStyle = '#e2e8f0'
  ctx.beginPath()
  ctx.moveTo(80, 930)
  ctx.lineTo(canvas.width - 80, 930)
  ctx.stroke()

  ctx.fillStyle = '#94a3b8'
  ctx.font = 'bold 15px sans-serif'
  ctx.fillText('Powered by ReviewNest • reviewnest.com', canvas.width / 2, 975)

  // Trigger download
  const cardDataUrl = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = cardDataUrl
  a.download = filename.endsWith('.png') ? filename : `${filename}-stand-card.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
