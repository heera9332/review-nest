import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  Eye,
  TrendingUp,
  QrCode,
  Star,
  Percent,
  ExternalLink,
  Store,
  Clock,
  Activity,
  Layers,
  ChevronRight,
  ShieldCheck,
  Building2,
  Users as UsersIcon,
} from 'lucide-react'

function formatTimeAgo(dateString?: string): string {
  if (!dateString) return 'just now'
  const date = new Date(dateString)
  const now = new Date()
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour}h ago`
  const diffDays = Math.floor(diffHour / 24)
  return `${diffDays}d ago`
}

export async function AnalyticsDashboardWidget(props: {
  payload?: Payload
  [key: string]: any
}) {
  let payload = props.payload
  if (!payload) {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  }

  // Fetch Businesses, Analytics records, and Vendor Users in parallel
  const [businessesRes, analyticsRes, vendorsCountRes, activeBusinessesRes, ratingsRes] =
    await Promise.all([
      payload.find({
        collection: 'businesses',
        depth: 1,
        limit: 100,
        overrideAccess: true,
        sort: '-stats.views',
      }),
      payload.find({
        collection: 'analytics',
        depth: 1,
        limit: 8,
        overrideAccess: true,
        sort: '-createdAt',
      }),
      payload.count({
        collection: 'users',
        where: { role: { equals: 'vendor' } },
        overrideAccess: true,
      }),
      payload.count({
        collection: 'businesses',
        where: { status: { equals: 'active' } },
        overrideAccess: true,
      }),
      payload.find({
        collection: 'analytics',
        where: { event: { equals: 'rating' } },
        limit: 100,
        overrideAccess: true,
      }),
    ])

  const totalBusinesses = businessesRes.totalDocs
  const businesses = businessesRes.docs
  const totalViews = businesses.reduce((acc, b) => acc + (b.stats?.views || 0), 0)
  const totalGoogleClicks = businesses.reduce((acc, b) => acc + (b.stats?.googleClicks || 0), 0)
  const totalQrScans = businesses.reduce((acc, b) => acc + (b.stats?.qrScans || 0), 0)
  const conversionRate =
    totalViews > 0 ? ((totalGoogleClicks / totalViews) * 100).toFixed(1) : '0.0'

  const totalRatings = ratingsRes.totalDocs
  const avgRating =
    totalRatings > 0
      ? (
          ratingsRes.docs.reduce((acc, r) => acc + (r.rating || 5), 0) / ratingsRes.docs.length
        ).toFixed(1)
      : '5.0'

  const topBusinesses = businesses.slice(0, 5)
  const recentEvents = analyticsRes.docs

  return (
    <div
      style={{
        margin: '0 0 36px 0',
        padding: '0',
        fontFamily: 'var(--font-body, system-ui, -apple-system, sans-serif)',
        color: 'var(--theme-text, #0f172a)',
      }}
    >
      {/* Platform Header & Quick Links */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          padding: '20px 24px',
          background: 'var(--theme-elevation-50, #f8fafc)',
          borderRadius: '12px',
          border: '1px solid var(--theme-elevation-150, #e2e8f0)',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity style={{ width: '20px', height: '20px', color: '#4f46e5' }} />
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                margin: 0,
                letterSpacing: '-0.02em',
                color: 'var(--theme-elevation-900, #0f172a)',
              }}
            >
              ReviewNest Platform Analytics
            </h2>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '600',
                padding: '2px 8px',
                borderRadius: '12px',
                background: '#e0e7ff',
                color: '#3730a3',
              }}
            >
              Live Telemetry
            </span>
          </div>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--theme-elevation-500, #64748b)',
              margin: '4px 0 0 0',
            }}
          >
            Real-time customer redirection, QR scans, and conversion telemetry across{' '}
            <strong style={{ color: 'var(--theme-text, #0f172a)' }}>{totalBusinesses}</strong>{' '}
            registered businesses.
          </p>
        </div>

        {/* Action Shortcuts */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link
            href="/dashboard"
            target="_blank"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              fontSize: '12px',
              fontWeight: '600',
              borderRadius: '8px',
              background: '#4f46e5',
              color: '#ffffff',
              textDecoration: 'none',
              transition: 'background 0.15s ease',
            }}
          >
            <span>Vendor Dashboard</span>
            <ExternalLink style={{ width: '13px', height: '13px' }} />
          </Link>
          <Link
            href="/admin/collections/businesses/create"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              fontSize: '12px',
              fontWeight: '600',
              borderRadius: '8px',
              background: 'var(--theme-elevation-100, #f1f5f9)',
              border: '1px solid var(--theme-elevation-200, #cbd5e1)',
              color: 'var(--theme-elevation-800, #1e293b)',
              textDecoration: 'none',
            }}
          >
            <span>+ Add Business</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
          marginBottom: '24px',
        }}
      >
        {/* Total Page Views */}
        <div
          style={{
            padding: '16px 18px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '10px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--theme-elevation-500, #64748b)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Page Views
            </span>
            <div
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: '#eff6ff',
                color: '#2563eb',
              }}
            >
              <Eye style={{ width: '16px', height: '16px' }} />
            </div>
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: '700',
              color: 'var(--theme-elevation-900, #0f172a)',
            }}
          >
            {totalViews.toLocaleString()}
          </div>
          <p
            style={{
              fontSize: '11px',
              color: 'var(--theme-elevation-400, #94a3b8)',
              margin: '4px 0 0 0',
            }}
          >
            Deduplicated session views
          </p>
        </div>

        {/* Google Redirects */}
        <div
          style={{
            padding: '16px 18px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '10px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--theme-elevation-500, #64748b)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Google Clicks
            </span>
            <div
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: '#ecfdf5',
                color: '#059669',
              }}
            >
              <TrendingUp style={{ width: '16px', height: '16px' }} />
            </div>
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#059669',
            }}
          >
            {totalGoogleClicks.toLocaleString()}
          </div>
          <p
            style={{
              fontSize: '11px',
              color: 'var(--theme-elevation-400, #94a3b8)',
              margin: '4px 0 0 0',
            }}
          >
            Visitors redirected to Google
          </p>
        </div>

        {/* QR Scans */}
        <div
          style={{
            padding: '16px 18px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '10px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--theme-elevation-500, #64748b)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              QR Scans
            </span>
            <div
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: '#e0e7ff',
                color: '#4f46e5',
              }}
            >
              <QrCode style={{ width: '16px', height: '16px' }} />
            </div>
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#4f46e5',
            }}
          >
            {totalQrScans.toLocaleString()}
          </div>
          <p
            style={{
              fontSize: '11px',
              color: 'var(--theme-elevation-400, #94a3b8)',
              margin: '4px 0 0 0',
            }}
          >
            Physical in-store scans
          </p>
        </div>

        {/* Star Rating Feedback */}
        <div
          style={{
            padding: '16px 18px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '10px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--theme-elevation-500, #64748b)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Avg Rating
            </span>
            <div
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: '#fef3c7',
                color: '#d97706',
              }}
            >
              <Star style={{ width: '16px', height: '16px' }} />
            </div>
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#d97706',
            }}
          >
            {avgRating} <span style={{ fontSize: '16px', color: '#f59e0b' }}>★</span>
          </div>
          <p
            style={{
              fontSize: '11px',
              color: 'var(--theme-elevation-400, #94a3b8)',
              margin: '4px 0 0 0',
            }}
          >
            From {totalRatings} customer ratings
          </p>
        </div>

        {/* Google Conversion Rate */}
        <div
          style={{
            padding: '16px 18px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '10px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--theme-elevation-500, #64748b)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Conversion
            </span>
            <div
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: '#f5f3ff',
                color: '#7c3aed',
              }}
            >
              <Percent style={{ width: '16px', height: '16px' }} />
            </div>
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#7c3aed',
            }}
          >
            {conversionRate}%
          </div>
          <p
            style={{
              fontSize: '11px',
              color: 'var(--theme-elevation-400, #94a3b8)',
              margin: '4px 0 0 0',
            }}
          >
            Clicks ÷ Unique Page Views
          </p>
        </div>
      </div>

      {/* Two Column Section: Top Businesses & Real-Time Event Feed */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
        }}
      >
        {/* Left Column: Top Performing Businesses */}
        <div
          style={{
            padding: '20px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '12px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
              borderBottom: '1px solid var(--theme-elevation-100, #f1f5f9)',
              paddingBottom: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 style={{ width: '17px', height: '17px', color: '#4f46e5' }} />
              <h3
                style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  margin: 0,
                  color: 'var(--theme-elevation-900, #0f172a)',
                }}
              >
                Top Performing Businesses
              </h3>
            </div>
            <Link
              href="/admin/collections/businesses"
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#4f46e5',
                textDecoration: 'none',
              }}
            >
              View All ({totalBusinesses}) &rarr;
            </Link>
          </div>

          {topBusinesses.length === 0 ? (
            <p style={{ fontSize: '12px', color: 'var(--theme-elevation-500, #64748b)' }}>
              No businesses created yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {topBusinesses.map((b, idx) => {
                const bViews = b.stats?.views || 0
                const bClicks = b.stats?.googleClicks || 0
                const bQr = b.stats?.qrScans || 0
                const bRate = bViews > 0 ? Math.round((bClicks / bViews) * 100) : 0

                return (
                  <div
                    key={b.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      background: 'var(--theme-elevation-100, #f8fafc)',
                      border: '1px solid var(--theme-elevation-150, #f1f5f9)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#4f46e5',
                          width: '16px',
                          textAlign: 'center',
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <Link
                          href={`/admin/collections/businesses/${b.id}`}
                          style={{
                            fontSize: '13px',
                            fontWeight: '600',
                            color: 'var(--theme-text, #0f172a)',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <span>{b.name}</span>
                          {b.isVerified ? (
                            <span
                              title="Verified by Admin"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '2px',
                                fontSize: '10px',
                                fontWeight: '600',
                                color: '#1d4ed8',
                                background: '#dbeafe',
                                padding: '1px 6px',
                                borderRadius: '4px',
                              }}
                            >
                              <ShieldCheck style={{ width: '11px', height: '11px' }} />
                              Verified
                            </span>
                          ) : (
                            <span
                              title="Pending Admin Verification"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '2px',
                                fontSize: '10px',
                                fontWeight: '600',
                                color: '#b45309',
                                background: '#fef3c7',
                                padding: '1px 6px',
                                borderRadius: '4px',
                              }}
                            >
                              Pending
                            </span>
                          )}
                        </Link>
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--theme-elevation-400, #94a3b8)',
                            fontFamily: 'monospace',
                          }}
                        >
                          /{b.slug}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: '700',
                            color: 'var(--theme-elevation-900, #0f172a)',
                          }}
                        >
                          {bViews} views
                        </div>
                        <div style={{ fontSize: '11px', color: '#059669', fontWeight: '500' }}>
                          {bClicks} sent ({bRate}%)
                        </div>
                      </div>
                      <Link
                        href={`/${b.slug}`}
                        target="_blank"
                        title="View Public Review Page"
                        style={{
                          padding: '4px',
                          borderRadius: '6px',
                          color: 'var(--theme-elevation-400, #94a3b8)',
                        }}
                      >
                        <ExternalLink style={{ width: '13px', height: '13px' }} />
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Column: Real-Time Activity Feed */}
        <div
          style={{
            padding: '20px',
            background: 'var(--theme-elevation-50, #ffffff)',
            borderRadius: '12px',
            border: '1px solid var(--theme-elevation-150, #e2e8f0)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
              borderBottom: '1px solid var(--theme-elevation-100, #f1f5f9)',
              paddingBottom: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock style={{ width: '17px', height: '17px', color: '#059669' }} />
              <h3
                style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  margin: 0,
                  color: 'var(--theme-elevation-900, #0f172a)',
                }}
              >
                Live Event Feed
              </h3>
            </div>
            <Link
              href="/admin/collections/analytics"
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#4f46e5',
                textDecoration: 'none',
              }}
            >
              All Events &rarr;
            </Link>
          </div>

          {recentEvents.length === 0 ? (
            <p style={{ fontSize: '12px', color: 'var(--theme-elevation-500, #64748b)' }}>
              No analytics telemetry captured yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentEvents.map((e) => {
                const businessName =
                  typeof e.business === 'object' && e.business !== null && 'name' in e.business
                    ? (e.business as { name: string }).name
                    : 'Business'

                let eventBadgeBg = '#eff6ff'
                let eventBadgeColor = '#2563eb'
                let eventLabel = 'Page View'

                if (e.event === 'google_click') {
                  eventBadgeBg = '#ecfdf5'
                  eventBadgeColor = '#059669'
                  eventLabel = 'Google Redirect'
                } else if (e.event === 'qr_scan') {
                  eventBadgeBg = '#e0e7ff'
                  eventBadgeColor = '#4f46e5'
                  eventLabel = 'QR Scan'
                } else if (e.event === 'rating') {
                  eventBadgeBg = '#fef3c7'
                  eventBadgeColor = '#d97706'
                  eventLabel = `⭐ ${e.rating || 5} Stars`
                } else if (e.event === 'internal_feedback') {
                  eventBadgeBg = '#fee2e2'
                  eventBadgeColor = '#dc2626'
                  eventLabel = `Feedback (${e.rating || 1}★)`
                }

                return (
                  <div
                    key={e.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'var(--theme-elevation-100, #f8fafc)',
                      border: '1px solid var(--theme-elevation-150, #f1f5f9)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '700',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: eventBadgeBg,
                          color: eventBadgeColor,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {eventLabel}
                      </span>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: 'var(--theme-text, #0f172a)',
                          maxWidth: '160px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {businessName}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          color: 'var(--theme-elevation-400, #94a3b8)',
                          textTransform: 'uppercase',
                        }}
                      >
                        {e.source || 'web'}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          color: 'var(--theme-elevation-400, #94a3b8)',
                        }}
                      >
                        {formatTimeAgo(e.createdAt)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
