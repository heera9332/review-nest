'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useMemo, useState } from 'react'
import { buildTrackOrderPath, type NormalizedTrackingData } from '@/lib/order-tracking'
import './OrderTrackingPanel.scss'

interface SyncApiResponse {
  ok?: boolean
  trackingConfigured?: boolean
  tracking?: NormalizedTrackingData | null
  message?: string
  error?: string
}

export const OrderTrackingPanel: React.FC = () => {
  const { id: docId } = useDocumentInfo()

  const orderNumber = useFormFields(([fields]) => fields.orderNumber?.value as string | undefined)
  const trackingNumber = useFormFields(
    ([fields]) => fields.trackingNumber?.value as string | undefined,
  )
  const referenceNumber = useFormFields(
    ([fields]) => fields.referenceNumber?.value as string | undefined,
  )
  const courierProvider = useFormFields(
    ([fields]) => (fields.courierProvider?.value as string | undefined) || 'dtdc',
  )
  const trackingStatus = useFormFields(
    ([fields]) => fields.trackingStatus?.value as string | undefined,
  )
  const estimatedDelivery = useFormFields(
    ([fields]) => fields.estimatedDelivery?.value as string | undefined,
  )
  const lastTrackedAt = useFormFields(
    ([fields]) => fields.lastTrackedAt?.value as string | undefined,
  )
  const trackingSnapshot = useFormFields(
    ([fields]) => fields.trackingSnapshot?.value as NormalizedTrackingData | undefined,
  )

  const [syncing, setSyncing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [liveData, setLiveData] = useState<NormalizedTrackingData | null>(null)
  const [banner, setBanner] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null,
  )

  const activeTracking = liveData ?? (trackingSnapshot?.provider === 'dtdc' ? trackingSnapshot : null)
  const shareIdentifier = trackingNumber?.trim() || orderNumber?.trim() || referenceNumber?.trim() || ''

  const sharePath = useMemo(() => {
    if (!shareIdentifier) return ''
    return buildTrackOrderPath(shareIdentifier)
  }, [shareIdentifier])

  const handleCopyLink = async () => {
    if (!sharePath || typeof window === 'undefined') return
    const fullUrl = `${window.location.origin}${sharePath}`
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setBanner({ type: 'info', text: `Copy this link: ${fullUrl}` })
    }
  }

  const handleSync = async () => {
    if (!docId) return
    setSyncing(true)
    setBanner(null)

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(String(docId))}/tracking`, {
        method: 'POST',
        credentials: 'include',
      })

      const data = (await res.json().catch(() => ({}))) as SyncApiResponse

      if (data.tracking) {
        setLiveData(data.tracking)
      }

      if (!res.ok || !data.ok) {
        setBanner({
          type: 'error',
          text:
            data.error ||
            data.message ||
            'Could not sync tracking details from DTDC right now.',
        })
        return
      }

      setBanner({
        type: 'success',
        text: `Synced latest status from DTDC: ${data.tracking?.status || 'Updated'}. Reload to see saved sidebar fields if needed.`,
      })
    } catch {
      setBanner({
        type: 'error',
        text: 'Network error while contacting DTDC tracking sync endpoint.',
      })
    } finally {
      setSyncing(false)
    }
  }

  if (!docId) {
    return (
      <div className="order-tracking-panel">
        <p className="order-tracking-panel__subtitle">
          Save this order first to sync live DTDC tracking updates and generate the customer
          tracking link.
        </p>
      </div>
    )
  }

  const displayStatus = activeTracking?.status || trackingStatus || 'Not synced yet'
  const displayEta =
    activeTracking?.revisedExpectedDeliveryDateFormatted ||
    activeTracking?.expectedDeliveryDateFormatted ||
    estimatedDelivery ||
    '—'
  const displayLastSync = activeTracking?.fetchedAt || lastTrackedAt || null

  return (
    <div className="order-tracking-panel">
      <div className="order-tracking-panel__header">
        <div>
          <h4 className="order-tracking-panel__title">DTDC Live Tracking Sync</h4>
          <p className="order-tracking-panel__subtitle">
            Pull the latest consignment scans from DTDC and share the tracking page with the
            customer.
          </p>
        </div>

        <div className="order-tracking-panel__actions">
          {sharePath && (
            <>
              <button
                className="order-tracking-panel__btn"
                onClick={() => void handleCopyLink()}
                type="button"
              >
                {copied ? 'Copied!' : 'Copy Customer Link'}
              </button>
              <a
                className="order-tracking-panel__btn"
                href={sharePath}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open Tracking Page
              </a>
            </>
          )}

          {courierProvider !== 'other' && (
            <button
              className="order-tracking-panel__btn order-tracking-panel__btn--primary"
              disabled={syncing}
              onClick={() => void handleSync()}
              type="button"
            >
              {syncing ? 'Syncing...' : 'Sync from DTDC'}
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div
          className={`order-tracking-panel__banner order-tracking-panel__banner--${banner.type}`}
          role="status"
        >
          {banner.text}
        </div>
      )}

      {sharePath && (
        <div className="order-tracking-panel__link-box">
          <span>
            <strong>Customer Tracking URL:</strong>{' '}
            <span className="order-tracking-panel__link-text">{sharePath}</span>
          </span>
        </div>
      )}

      <div className="order-tracking-panel__meta-grid">
        <div className="order-tracking-panel__meta-item">
          <span className="order-tracking-panel__meta-label">Current Status</span>
          <span className="order-tracking-panel__meta-value">{displayStatus}</span>
        </div>
        <div className="order-tracking-panel__meta-item">
          <span className="order-tracking-panel__meta-label">Expected Delivery</span>
          <span className="order-tracking-panel__meta-value">{displayEta}</span>
        </div>
        <div className="order-tracking-panel__meta-item">
          <span className="order-tracking-panel__meta-label">Last Synced</span>
          <span className="order-tracking-panel__meta-value">
            {displayLastSync ? new Date(displayLastSync).toLocaleString() : 'Never'}
          </span>
        </div>
      </div>

      {activeTracking?.events && activeTracking.events.length > 0 && (
        <div>
          <span className="order-tracking-panel__meta-label">
            Recent Scans ({activeTracking.events.length})
          </span>
          <ul className="order-tracking-panel__events">
            {activeTracking.events.slice(0, 5).map((ev, idx) => (
              <li className="order-tracking-panel__event" key={`${ev.code}-${ev.actionDateRaw}-${idx}`}>
                <div className="order-tracking-panel__event-title">
                  {ev.action}
                  {ev.origin ? ` — ${ev.origin}` : ''}
                </div>
                <div className="order-tracking-panel__event-meta">
                  {[ev.actionDateFormatted, ev.actionTimeFormatted, ev.remarks]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
