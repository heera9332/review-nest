'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  QrCode,
  Download,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  Printer,
  FileImage,
  FileCode,
  Loader2,
  X,
  Share2,
} from 'lucide-react'
import { getPublicBusinessUrl, getPublicDisplayHost } from '@/lib/site-url'
import {
  generateQrDataUrl,
  downloadQrPng,
  downloadQrSvg,
  downloadPrintableCard,
  copyQrImageToClipboard,
} from '@/lib/qr'

export interface BusinessQrCodeProps {
  slug: string
  businessName: string
  stats?: {
    views?: number | null
    qrScans?: number | null
    googleClicks?: number | null
  } | null
  variant?: 'card' | 'modal'
  onClose?: () => void
}

export function BusinessQrCode({
  slug,
  businessName,
  stats,
  variant = 'card',
  onClose,
}: BusinessQrCodeProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [copiedImage, setCopiedImage] = useState(false)
  const [downloadDropdown, setDownloadDropdown] = useState(false)
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const publicUrl = `${getPublicBusinessUrl(slug)}?source=qr`
  const displayHost = getPublicDisplayHost()

  useEffect(() => {
    let isCurrent = true
    setLoading(true)

    generateQrDataUrl(publicUrl, { width: 480, margin: 2, errorCorrectionLevel: 'H' })
      .then((dataUrl) => {
        if (isCurrent) {
          setQrDataUrl(dataUrl)
          setLoading(false)
        }
      })
      .catch((err) => {
        console.error('Failed to generate real QR code:', err)
        if (isCurrent) setLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [publicUrl])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDownloadDropdown(false)
      }
    }
    if (downloadDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [downloadDropdown])

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    } catch (err) {
      console.warn('Failed to copy URL:', err)
    }
  }

  const handleCopyImage = async () => {
    const success = await copyQrImageToClipboard(publicUrl)
    if (success) {
      setCopiedImage(true)
      setTimeout(() => setCopiedImage(false), 2000)
    } else {
      // Fallback to copying URL
      handleCopyUrl()
    }
  }

  const handleDownload = async (format: 'png' | 'svg' | 'card') => {
    setDownloadingFormat(format)
    setDownloadDropdown(false)
    try {
      if (format === 'png') {
        await downloadQrPng(publicUrl, `${slug}-qr-code`, 1024)
      } else if (format === 'svg') {
        await downloadQrSvg(publicUrl, `${slug}-qr-code`)
      } else if (format === 'card') {
        await downloadPrintableCard(businessName, publicUrl, `${slug}-review-card`)
      }
    } catch (err) {
      console.error(`Failed to download ${format}:`, err)
    } finally {
      setDownloadingFormat(null)
    }
  }

  if (variant === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
        <div className="w-full max-w-sm rounded-xl border bg-background p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-foreground">Scannable QR Code</h3>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted transition"
                aria-label="Close QR Modal"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* QR Code Container */}
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 p-5 text-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm transition hover:shadow-md">
              {loading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                  <span>Generating QR...</span>
                </div>
              ) : qrDataUrl ? (
                // Real Scannable QR Code
                <img
                  src={qrDataUrl}
                  alt={`Real QR code for ${businessName}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="text-xs text-destructive">Failed to render QR</div>
              )}
            </div>

            <h4 className="mt-3 text-sm font-semibold text-foreground">{businessName}</h4>
            <p className="font-mono text-xs text-muted-foreground mt-0.5">
              {displayHost}/{slug}
            </p>

            <div className="mt-2.5 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
              <span className="font-medium text-foreground">{stats?.views || 0} views</span>
              <span>•</span>
              <span className="font-semibold text-indigo-600">{stats?.qrScans || 0} QR scans</span>
            </div>
          </div>

          {/* Download & Actions Section */}
          <div className="mt-4 space-y-2">
            {/* Primary Download Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <div className="flex rounded-lg shadow-xs">
                <button
                  type="button"
                  onClick={() => handleDownload('png')}
                  disabled={loading || Boolean(downloadingFormat)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-l-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-50"
                >
                  {downloadingFormat === 'png' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Downloading PNG...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>Download QR Code (PNG)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDownloadDropdown(!downloadDropdown)}
                  disabled={loading || Boolean(downloadingFormat)}
                  className="inline-flex items-center rounded-r-lg border-l border-indigo-500 bg-indigo-600 px-2 py-2 text-white hover:bg-indigo-700 transition disabled:opacity-50"
                  aria-label="More download formats"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Download options popup menu */}
              {downloadDropdown && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-lg border bg-popover p-1 shadow-lg animate-in fade-in zoom-in-95 duration-100">
                  <button
                    type="button"
                    onClick={() => handleDownload('png')}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-popover-foreground hover:bg-muted transition"
                  >
                    <FileImage className="h-3.5 w-3.5 text-indigo-600" />
                    <div className="flex flex-col">
                      <span>High-Res PNG (1024×1024)</span>
                      <span className="text-[10px] text-muted-foreground">Crisp image for menus, flyers &amp; web</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload('svg')}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-popover-foreground hover:bg-muted transition"
                  >
                    <FileCode className="h-3.5 w-3.5 text-indigo-600" />
                    <div className="flex flex-col">
                      <span>Vector SVG Format</span>
                      <span className="text-[10px] text-muted-foreground">Scalable vector for large banners &amp; print</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload('card')}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-popover-foreground hover:bg-muted transition"
                  >
                    <Printer className="h-3.5 w-3.5 text-indigo-600" />
                    <div className="flex flex-col">
                      <span>Printable Counter Card (A6)</span>
                      <span className="text-[10px] text-muted-foreground">Ready-to-print tabletop review sign</span>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Quick action buttons: Copy Image & Copy URL */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyImage}
                disabled={loading}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-background px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition shadow-2xs"
                title="Copy QR image directly to clipboard"
              >
                {copiedImage ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600 font-semibold">Image Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Copy Image</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-background px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition shadow-2xs"
                title="Copy destination link"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600 font-semibold">URL Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            </div>

            {/* Test link */}
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70 transition"
            >
              <span>Test Public Page (via QR)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Card Variant (Embedded in Dashboard Right Column)
  return (
    <div id="qr-codes" className="rounded-xl border bg-card p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <QrCode className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-foreground">QR Code Preview</h3>
        </div>
        <span className="text-[10px] text-muted-foreground font-mono">
          /{slug}
        </span>
      </div>

      {/* Real QR Display */}
      <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 p-5 text-center">
        <div className="relative flex h-36 w-36 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition hover:shadow-md">
          {loading ? (
            <div className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
              <span className="text-[11px]">Generating...</span>
            </div>
          ) : qrDataUrl ? (
            // Real Scannable QR Code
            <img
              src={qrDataUrl}
              alt={`Real QR code for ${businessName}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="text-xs text-destructive">Failed to render QR</div>
          )}
        </div>

        <p className="mt-2.5 text-center text-xs font-semibold text-foreground">
          {businessName}
        </p>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          Scan with any mobile camera to test
        </p>

        <div className="mt-2 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
          <span className="font-medium text-foreground">{stats?.views || 0} views</span>
          <span>•</span>
          <span className="font-medium text-indigo-600">{stats?.qrScans || 0} QR scans</span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 space-y-2">
        {/* Download Split Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <div className="flex rounded-lg shadow-xs">
            <button
              type="button"
              onClick={() => handleDownload('png')}
              disabled={loading || Boolean(downloadingFormat)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-l-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {downloadingFormat === 'png' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Downloading...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Download QR Code</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setDownloadDropdown(!downloadDropdown)}
              disabled={loading || Boolean(downloadingFormat)}
              className="inline-flex items-center rounded-r-lg border-l border-indigo-500 bg-indigo-600 px-2 py-2 text-white hover:bg-indigo-700 transition disabled:opacity-50"
              aria-label="More download formats"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Download options popup menu */}
          {downloadDropdown && (
            <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-lg border bg-popover p-1 shadow-lg animate-in fade-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => handleDownload('png')}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-popover-foreground hover:bg-muted transition"
              >
                <FileImage className="h-3.5 w-3.5 text-indigo-600" />
                <div className="flex flex-col">
                  <span>PNG Image (1024×1024)</span>
                  <span className="text-[10px] text-muted-foreground">Standard high-resolution graphic</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('svg')}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-popover-foreground hover:bg-muted transition"
              >
                <FileCode className="h-3.5 w-3.5 text-indigo-600" />
                <div className="flex flex-col">
                  <span>Vector SVG</span>
                  <span className="text-[10px] text-muted-foreground">Lossless vector for print</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('card')}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-popover-foreground hover:bg-muted transition"
              >
                <Printer className="h-3.5 w-3.5 text-indigo-600" />
                <div className="flex flex-col">
                  <span>Tabletop Stand Sign (A6)</span>
                  <span className="text-[10px] text-muted-foreground">Ready-to-print counter sign</span>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Copy Image & URL */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyImage}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition shadow-2xs"
            title="Copy QR image to clipboard"
          >
            {copiedImage ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-600 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Copy Image</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition shadow-2xs"
            title="Copy QR URL"
          >
            {copiedUrl ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-600 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Copy URL</span>
              </>
            )}
          </button>
        </div>

        {/* Test Public Page Link */}
        <a
          href={publicUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70 transition"
        >
          <span>Test Public Page (via QR)</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  )
}
