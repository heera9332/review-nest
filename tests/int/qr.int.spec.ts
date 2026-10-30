import { describe, it, expect } from 'vitest'
import { generateQrDataUrl, generateQrSvg } from '@/lib/qr'

describe('QR Code Generation Library', () => {
  it('generates a real PNG data URL for public review destinations', async () => {
    const testUrl = 'https://reviewnest.com/acme-cafe?source=qr'
    const dataUrl = await generateQrDataUrl(testUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'H',
    })

    expect(dataUrl).toBeDefined()
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true)
    expect(dataUrl.length).toBeGreaterThan(1000)
  })

  it('generates a real, valid SVG string for vector printing', async () => {
    const testUrl = 'https://reviewnest.com/acme-cafe?source=qr'
    const svg = await generateQrSvg(testUrl, {
      margin: 2,
      errorCorrectionLevel: 'H',
    })

    expect(svg).toBeDefined()
    expect(svg.includes('<svg')).toBe(true)
    expect(svg.includes('xmlns="http://www.w3.org/2000/svg"')).toBe(true)
    expect(svg.includes('</svg>')).toBe(true)
  })

  it('respects custom error correction and colors', async () => {
    const testUrl = 'https://reviewnest.com/custom-test'
    const svg = await generateQrSvg(testUrl, {
      darkColor: '#4f46e5',
      lightColor: '#ffffff',
      errorCorrectionLevel: 'M',
    })

    expect(svg).toContain('#4f46e5')
  })
})
