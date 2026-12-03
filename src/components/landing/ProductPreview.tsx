'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import QRCode from 'qrcode'
import {
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  ChevronDown,
  ArrowUpRight,
  QrCode,
  Code2,
  Inbox,
  Building2,
  Star,
  Download,
  TrendingUp,
} from 'lucide-react'
import { SAMPLE_BUSINESSES, SAMPLE_FEEDBACK_ITEMS, SampleFeedbackItem } from './data'
import { getPublicBusinessUrl, getPublicEmbedUrl } from '@/lib/site-url'
import { Reveal } from './Reveal'

type DashboardTab = 'businesses' | 'links' | 'embeds' | 'inbox'

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('businesses')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Draft'>('all')

  // Selected business for Links/QR and Embed tabs
  const [selectedSlug, setSelectedSlug] = useState(SAMPLE_BUSINESSES[0].slug)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [embedHeight, setEmbedHeight] = useState<number>(620)
  const [copiedEmbed, setCopiedEmbed] = useState(false)

  // Interactive private feedback inbox state
  const [feedbackItems, setFeedbackItems] = useState<SampleFeedbackItem[]>(SAMPLE_FEEDBACK_ITEMS)

  const selectedBusiness =
    SAMPLE_BUSINESSES.find((b) => b.slug === selectedSlug) || SAMPLE_BUSINESSES[0]

  const publicUrl = getPublicBusinessUrl(selectedBusiness.slug)
  const qrTrackingUrl = `${publicUrl}?source=qr`
  const embedUrl = getPublicEmbedUrl(selectedBusiness.slug)
  const embedSnippet = `<iframe\n  src="${embedUrl}"\n  title="${selectedBusiness.name} Reviews"\n  width="100%"\n  height="${embedHeight}"\n  style="border: 0; border-radius: 16px;"\n  loading="lazy"\n></iframe>`

  useEffect(() => {
    let active = true
    QRCode.toDataURL(qrTrackingUrl, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [qrTrackingUrl])

  const handleCopy = (id: string, value: string) => {
    navigator.clipboard?.writeText?.(value).catch(() => {})
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCopyEmbed = () => {
    navigator.clipboard?.writeText?.(embedSnippet).catch(() => {})
    setCopiedEmbed(true)
    setTimeout(() => setCopiedEmbed(false), 2000)
  }

  const handleCycleFeedbackStatus = (id: string) => {
    const order: Array<SampleFeedbackItem['status']> = ['new', 'reviewed', 'resolved']
    setFeedbackItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        const nextStatus = order[(order.indexOf(item.status) + 1) % order.length]
        return { ...item, status: nextStatus }
      }),
    )
  }

  const filteredBusinesses = SAMPLE_BUSINESSES.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.category.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const tabs: Array<{ id: DashboardTab; label: string; count?: number; icon: React.ReactNode }> = [
    {
      id: 'businesses',
      label: 'Businesses',
      count: SAMPLE_BUSINESSES.length,
      icon: <Building2 className="h-3.5 w-3.5" />,
    },
    {
      id: 'links',
      label: 'QR & Share Links',
      icon: <QrCode className="h-3.5 w-3.5" />,
    },
    {
      id: 'embeds',
      label: 'Embed Snippets',
      icon: <Code2 className="h-3.5 w-3.5" />,
    },
    {
      id: 'inbox',
      label: 'Private Inbox',
      count: feedbackItems.filter((f) => f.status === 'new').length,
      icon: <Inbox className="h-3.5 w-3.5" />,
    },
  ]

  return (
    <section
      id="product-preview"
      className="scroll-mt-16 py-20 md:py-28 bg-white border-t border-neutral-200/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-700">
            Interactive Workspace Preview
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            One Workspace for Every Location, QR Code &amp; Private Reply
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Switch tabs below to inspect how ReviewNest handles multi-location links, real QR
            generation, website embeds, and private 1–3★ resolution.
          </p>
        </Reveal>

        {/* Dashboard Shell Mockup */}
        <Reveal delayMs={100}>
          <div className="mt-14 overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-xl shadow-neutral-900/6">
            {/* SaaS Frame Top Header */}
            <div className="flex flex-wrap items-center justify-between border-b border-neutral-200 bg-neutral-900 px-4 py-3 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white font-bold text-xs">
                  RN
                </div>
                <span className="text-sm font-semibold tracking-tight text-white">
                  ReviewNest Dashboard
                </span>
                <span className="hidden sm:inline-block text-neutral-600">/</span>
                <div className="hidden sm:flex items-center gap-1 text-xs text-neutral-300">
                  <span className="font-medium text-neutral-200">Multi-Location Workspace</span>
                  <ChevronDown className="h-3 w-3 text-neutral-400" />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  1,018 Views • 456 Google Clicks
                </span>
                <div className="h-7 w-7 rounded-full bg-neutral-800 text-xs font-medium flex items-center justify-center text-neutral-300 border border-neutral-700">
                  RN
                </div>
              </div>
            </div>

            {/* Interactive Sub Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 bg-neutral-50/70 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-1.5 text-xs font-medium overflow-x-auto max-w-full pb-0.5 sm:pb-0">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 transition-all duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-white border border-neutral-200 text-neutral-900 shadow-2xs font-semibold'
                          : 'text-neutral-600 hover:bg-neutral-200/50 hover:text-neutral-900'
                      }`}
                    >
                      <span className={isActive ? 'text-indigo-600' : 'text-neutral-400'}>
                        {tab.icon}
                      </span>
                      <span>{tab.label}</span>
                      {typeof tab.count === 'number' && (
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                            isActive
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-neutral-200/70 text-neutral-600'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              <Link
                href="/dashboard/businesses/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Business
              </Link>
            </div>

            {/* TAB 1: Businesses Table */}
            {activeTab === 'businesses' && (
              <div key="tab-businesses" className="animate-panel-enter">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6 sm:py-3.5 border-b border-neutral-100">
                  <div className="flex flex-wrap items-center gap-2.5 flex-1">
                    <div className="relative w-full max-w-xs">
                      <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Search business, category, or slug..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pl-8 pr-3 text-xs text-neutral-800 placeholder-neutral-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                      />
                    </div>

                    <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-[11px]">
                      {(['all', 'Active', 'Draft'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`rounded-md px-2.5 py-1 font-medium capitalize transition cursor-pointer ${
                            statusFilter === status
                              ? 'bg-white text-neutral-900 shadow-2xs'
                              : 'text-neutral-500 hover:text-neutral-800'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs text-neutral-500">
                    Showing{' '}
                    <span className="font-semibold text-neutral-800">
                      {filteredBusinesses.length}
                    </span>{' '}
                    locations
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-neutral-50/50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        <th scope="col" className="py-3 pl-4 pr-3 sm:pl-6">
                          Business
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Status
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Public Link
                        </th>
                        <th scope="col" className="hidden md:table-cell px-3 py-3">
                          Funnel Stats
                        </th>
                        <th scope="col" className="px-3 py-3 text-right pr-4 sm:pr-6">
                          Quick Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 text-xs">
                      {filteredBusinesses.map((item) => (
                        <tr key={item.id} className="hover:bg-neutral-50/80 transition-colors">
                          <td className="py-3.5 pl-4 pr-3 sm:pl-6">
                            <div className="flex items-center gap-3">
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-bold text-white text-xs shadow-2xs"
                                style={{ backgroundColor: item.primaryColor }}
                              >
                                {item.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-semibold text-neutral-900">{item.name}</div>
                                <div className="text-[11px] text-neutral-500">{item.category}</div>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            {item.status === 'Active' ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200/60">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200/60">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                Draft
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-1.5 font-mono text-[11px] text-neutral-600">
                              <span className="rounded bg-neutral-100 px-2 py-0.5">
                                /{item.slug}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSlug(item.slug)
                                  setActiveTab('links')
                                }}
                                className="text-neutral-400 hover:text-indigo-600 cursor-pointer"
                                title="View QR code for this business"
                              >
                                <QrCode className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>

                          <td className="hidden md:table-cell px-3 py-3.5">
                            <div className="flex items-center gap-3 text-[11px]">
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <TrendingUp className="h-3 w-3" />
                                {item.reviewClicks} Google clicks
                              </span>
                              <span className="text-neutral-400">•</span>
                              <span className="text-neutral-600">{item.qrScans} QR</span>
                            </div>
                          </td>

                          <td className="px-3 py-3.5 text-right pr-4 sm:pr-6">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleCopy(item.id, getPublicBusinessUrl(item.slug))}
                                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 shadow-2xs transition cursor-pointer"
                              >
                                {copiedId === item.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    <span className="text-emerald-600 font-semibold">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3 text-neutral-400" />
                                    <span>Copy Link</span>
                                  </>
                                )}
                              </button>

                              <Link
                                href="/dashboard"
                                className="hidden sm:inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Open
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredBusinesses.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-xs text-neutral-500">
                            No sample businesses match &ldquo;{searchQuery}&rdquo;.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: Live QR & Share Links */}
            {activeTab === 'links' && (
              <div key="tab-links" className="animate-panel-enter p-5 sm:p-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                  <div className="lg:col-span-7 space-y-5">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        Select Location
                      </label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {SAMPLE_BUSINESSES.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedSlug(b.slug)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                              b.slug === selectedBusiness.slug
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                            }`}
                          >
                            {b.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                          QR Tracking Destination (?source=qr)
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2">
                          <span className="truncate font-mono text-xs text-neutral-800">
                            {qrTrackingUrl}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy('qr-url', qrTrackingUrl)}
                            className="inline-flex shrink-0 items-center gap-1 rounded bg-neutral-100 px-2 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-200 cursor-pointer"
                          >
                            {copiedId === 'qr-url' ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedId === 'qr-url' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                        <div className="rounded-lg bg-white p-3 border border-neutral-200/80">
                          <p className="text-neutral-500 text-[11px]">Tracked QR Scans</p>
                          <p className="mt-0.5 text-lg font-bold text-neutral-900">
                            {selectedBusiness.qrScans}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white p-3 border border-neutral-200/80">
                          <p className="text-neutral-500 text-[11px]">Google Redirects</p>
                          <p className="mt-0.5 text-lg font-bold text-emerald-600">
                            {selectedBusiness.reviewClicks}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Generated QR Code */}
                  <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50/60 p-6 text-center">
                    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
                      {qrDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={qrDataUrl}
                          alt={`QR code for ${selectedBusiness.name}`}
                          className="h-40 w-40 object-contain"
                        />
                      ) : (
                        <div className="flex h-40 w-40 items-center justify-center text-neutral-400">
                          <QrCode className="h-12 w-12" />
                        </div>
                      )}
                    </div>
                    <p className="mt-3 text-xs font-semibold text-neutral-900">
                      {selectedBusiness.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Scan with your phone camera to test live QR encoding
                    </p>
                    {qrDataUrl && (
                      <a
                        href={qrDataUrl}
                        download={`${selectedBusiness.slug}-qr.png`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 shadow-2xs hover:bg-neutral-50"
                      >
                        <Download className="h-3.5 w-3.5 text-indigo-600" />
                        Download Sample PNG
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Embed Snippets */}
            {activeTab === 'embeds' && (
              <div key="tab-embeds" className="animate-panel-enter p-5 sm:p-8">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900">
                          Ready-to-Paste Website Iframe
                        </h3>
                        <p className="text-xs text-neutral-500">
                          Works with WordPress, Webflow, Shopify, or any HTML page.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-neutral-500">Height:</span>
                        {[520, 620, 720].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setEmbedHeight(h)}
                            className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer ${
                              embedHeight === h
                                ? 'bg-indigo-600 text-white'
                                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                            }`}
                          >
                            {h}px
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 p-4 text-xs font-mono text-neutral-200">
                      <button
                        type="button"
                        onClick={handleCopyEmbed}
                        className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-neutral-800 px-2.5 py-1 text-[11px] font-sans font-semibold text-neutral-200 hover:bg-neutral-700 cursor-pointer"
                      >
                        {copiedEmbed ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy Snippet</span>
                          </>
                        )}
                      </button>
                      <pre className="overflow-x-auto pr-24 leading-relaxed text-[11px] text-indigo-200">
                        {embedSnippet}
                      </pre>
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                    <div className="flex items-center justify-between text-xs font-medium text-neutral-600 pb-2.5 border-b border-neutral-200/70">
                      <span>Embed Route Preview</span>
                      <span className="font-mono text-[11px] text-indigo-600">
                        /embed/{selectedBusiness.slug}
                      </span>
                    </div>
                    <div className="mt-3 rounded-lg border border-neutral-200 bg-white p-4 text-center shadow-2xs">
                      <div
                        className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-white"
                        style={{ backgroundColor: selectedBusiness.primaryColor }}
                      >
                        {selectedBusiness.name.slice(0, 2).toUpperCase()}
                      </div>
                      <p className="mt-2 text-xs font-semibold text-neutral-900">
                        {selectedBusiness.name}
                      </p>
                      <div className="mt-2 flex justify-center gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <div className="mt-3 rounded-md bg-neutral-900 py-1.5 text-[11px] font-semibold text-white">
                        Continue to Google Reviews
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Private Feedback Inbox */}
            {activeTab === 'inbox' && (
              <div key="tab-inbox" className="animate-panel-enter p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-900">
                      1–3★ Private Resolution Inbox
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Click any status pill below to cycle New → Reviewed → Resolved just like in
                      your dashboard.
                    </p>
                  </div>
                  <Link
                    href="/dashboard/reviews"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Open Full Inbox <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                <div className="space-y-3">
                  {feedbackItems.map((fb) => {
                    const statusStyle =
                      fb.status === 'new'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : fb.status === 'reviewed'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'

                    return (
                      <div
                        key={fb.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200/90 bg-neutral-50/40 p-4 sm:flex-row sm:items-center hover:bg-white transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-neutral-900">
                              {fb.customerName}
                            </span>
                            <span className="text-neutral-400">•</span>
                            <span className="font-medium text-indigo-600">{fb.businessName}</span>
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                              {fb.rating}★
                            </span>
                            <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-neutral-500">
                              {fb.source}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-700 leading-relaxed">{fb.feedback}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="text-[11px] text-neutral-400">{fb.timeAgo}</span>
                          <button
                            type="button"
                            onClick={() => handleCycleFeedbackStatus(fb.id)}
                            className={`rounded-full border px-3 py-1 text-[11px] font-semibold capitalize transition active:scale-95 cursor-pointer ${statusStyle}`}
                            title="Click to toggle status"
                          >
                            {fb.status}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Footer of the Workspace Frame */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 bg-neutral-50/70 px-4 py-3 text-xs text-neutral-500 sm:px-6">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Multi-tenant isolation, verification &amp; analytics enabled</span>
              </div>
              <Link
                href="/signup"
                className="font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Create your own workspace <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
