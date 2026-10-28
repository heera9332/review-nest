'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  TrendingUp,
  QrCode,
  Code2,
  Star,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Filter,
  Sparkles,
  Share2,
  Eye,
  Sliders,
  Globe,
} from 'lucide-react'
import { SAMPLE_BUSINESSES, BusinessItem } from '@/components/landing/data'

export default function DashboardPage() {
  const [businesses, setBusinesses] = useState<BusinessItem[]>(SAMPLE_BUSINESSES)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Draft'>('All')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [selectedEmbedBusiness, setSelectedEmbedBusiness] = useState<BusinessItem>(SAMPLE_BUSINESSES[0])
  const [embedCopied, setEmbedCopied] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newBusinessName, setNewBusinessName] = useState('')
  const [newBusinessCategory, setNewBusinessCategory] = useState('')
  const [newBusinessSlug, setNewBusinessSlug] = useState('')
  const [newBusinessGoogleUrl, setNewBusinessGoogleUrl] = useState('')

  const handleCopyLink = (id: string, slug: string) => {
    navigator.clipboard?.writeText?.(`https://reviewnest.com/${slug}`)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCopyEmbed = () => {
    const snippet = `<iframe src="https://reviewnest.com/embed/${selectedEmbedBusiness.slug}" width="100%" height="480" frameborder="0" style="border:0; border-radius:12px; overflow:hidden;"></iframe>`
    navigator.clipboard?.writeText?.(snippet)
    setEmbedCopied(true)
    setTimeout(() => setEmbedCopied(false), 2000)
  }

  const handleCreateBusiness = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBusinessName.trim()) return

    const slug = newBusinessSlug.trim() || newBusinessName.toLowerCase().replace(/[^a-z0-9]/g, '-')
    const created: BusinessItem = {
      id: `b-${Date.now()}`,
      name: newBusinessName.trim(),
      category: newBusinessCategory.trim() || 'General Business',
      slug,
      status: 'Active',
      googleConnected: Boolean(newBusinessGoogleUrl.trim()),
      lastUpdated: 'Just now',
      reviewClicks: 0,
    }

    setBusinesses([created, ...businesses])
    setNewBusinessName('')
    setNewBusinessCategory('')
    setNewBusinessSlug('')
    setNewBusinessGoogleUrl('')
    setShowCreateModal(false)
  }

  const filteredBusinesses = businesses.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.category.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = statusFilter === 'All' || b.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalClicks = businesses.reduce((acc, curr) => acc + curr.reviewClicks, 0)
  const activeCount = businesses.filter((b) => b.status === 'Active').length

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Business &amp; Review Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage multi-tenant business profiles, monitor customer review redirects, and generate public links.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Business
          </button>
        </div>
      </div>

      {/* 4 Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Stat 1 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Total Businesses</span>
            <Building2 className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{businesses.length}</span>
            <span className="text-xs font-medium text-emerald-600">{activeCount} Active</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Across multi-tenant organization</p>
        </div>

        {/* Stat 2 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Reviews Redirected</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{totalClicks}</span>
            <span className="text-xs font-medium text-emerald-600">+14% this month</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Forwarded to Google Reviews</p>
        </div>

        {/* Stat 3 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Avg. Rating Sentiment</span>
            <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">4.9 / 5.0</span>
            <span className="text-xs font-medium text-amber-600">High Trust</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">From customer review page prompts</p>
        </div>

        {/* Stat 4 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Active QR Codes</span>
            <QrCode className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{businesses.length * 2}</span>
            <span className="text-xs font-medium text-indigo-600">Print &amp; Digital</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Counter cards &amp; receipt codes</p>
        </div>
      </div>

      {/* Main Content Grid: Business Profiles Table & Quick Embed Widget */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Businesses Table (8 cols on lg) */}
        <div id="businesses" className="lg:col-span-8 rounded-xl border bg-card shadow-xs overflow-hidden">
          {/* Table Toolbar */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/30">
            <div>
              <h2 className="text-base font-semibold text-foreground">Client Businesses</h2>
              <p className="text-xs text-muted-foreground">
                Showing {filteredBusinesses.length} of {businesses.length} profiles
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search profiles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 w-44 sm:w-56 rounded-md border bg-background pl-8 pr-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Status filter toggle */}
              <div className="inline-flex rounded-md border bg-background p-0.5 text-xs">
                {(['All', 'Active', 'Draft'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                      statusFilter === filter
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="py-3 pl-4 pr-3 sm:pl-6">
                    Business Profile
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Public Page URL
                  </th>
                  <th scope="col" className="hidden sm:table-cell px-3 py-3">
                    Google Dest.
                  </th>
                  <th scope="col" className="px-3 py-3 text-right pr-4 sm:pr-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs">
                {filteredBusinesses.map((b) => (
                  <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                    {/* Name & Category */}
                    <td className="py-3.5 pl-4 pr-3 sm:pl-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 font-bold text-indigo-700 text-xs">
                          {b.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{b.name}</div>
                          <div className="text-[11px] text-muted-foreground">{b.category}</div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3.5">
                      {b.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Draft
                        </span>
                      )}
                    </td>

                    {/* Public URL */}
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <span className="rounded bg-muted px-1.5 py-0.5">/{b.slug}</span>
                        <a
                          href={`https://reviewnest.com/${b.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Open public review page"
                          className="hover:text-primary"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </td>

                    {/* Google status */}
                    <td className="hidden sm:table-cell px-3 py-3.5">
                      {b.googleConnected ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-foreground font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Connected
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground italic">Missing URL</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-3 py-3.5 text-right pr-4 sm:pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(b.id, b.slug)}
                          className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted shadow-2xs transition"
                          title="Copy public link"
                        >
                          {copiedId === b.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-600">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-muted-foreground" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedEmbedBusiness(b)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium shadow-2xs transition ${
                            selectedEmbedBusiness.id === b.id
                              ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                              : 'bg-background text-foreground hover:bg-muted'
                          }`}
                          title="Select for embed preview"
                        >
                          <Code2 className="h-3 w-3" />
                          <span>Embed</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Embed Snippet & Quick QR Code Generator (4 cols on lg) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Embed Code Snippet Generator */}
          <div id="embeds" className="rounded-xl border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-foreground">Embed Widget</h3>
              </div>
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                iFrame
              </span>
            </div>

            <p className="mt-1.5 text-xs text-muted-foreground">
              Embed review collection for{' '}
              <strong className="text-foreground">{selectedEmbedBusiness.name}</strong> onto any website.
            </p>

            <div className="mt-3.5 rounded-lg border bg-muted/60 p-3 font-mono text-[11px] text-muted-foreground break-all">
              {`<iframe src="https://reviewnest.com/embed/${selectedEmbedBusiness.slug}" width="100%" height="480" frameborder="0"></iframe>`}
            </div>

            <button
              type="button"
              onClick={handleCopyEmbed}
              className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted shadow-2xs transition"
            >
              {embedCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Copied to Clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Copy Embed Code</span>
                </>
              )}
            </button>
          </div>

          {/* Quick QR Code Card */}
          <div id="qr-codes" className="rounded-xl border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-foreground">QR Code Preview</h3>
              </div>
              <span className="text-[10px] text-muted-foreground font-mono">
                /{selectedEmbedBusiness.slug}
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-5">
              {/* Minimal SVG QR code illustration */}
              <div className="relative flex h-28 w-28 items-center justify-center rounded-lg border bg-white p-2 shadow-2xs">
                <div className="grid grid-cols-5 gap-1 w-full h-full p-1">
                  {Array.from({ length: 25 }).map((_, i) => (
                    <div
                      key={i}
                      className={`rounded-2xs ${
                        [0, 1, 2, 4, 5, 8, 10, 12, 14, 16, 20, 21, 23, 24].includes(i)
                          ? 'bg-neutral-900'
                          : 'bg-neutral-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-center text-[11px] font-medium text-foreground">
                {selectedEmbedBusiness.name}
              </p>
              <p className="text-[10px] text-muted-foreground">Scan to open review destination</p>
            </div>

            <a
              href={`https://reviewnest.com/${selectedEmbedBusiness.slug}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
            >
              <span>Test Live Review Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Recent Redirect Activity Stream */}
      <div id="activity" className="rounded-xl border bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-foreground">Recent Customer Redirects</h2>
          </div>
          <span className="text-xs text-muted-foreground">Live Telemetry</span>
        </div>

        <div className="mt-4 divide-y text-xs">
          {[
            {
              business: 'Apex Physio & Wellness',
              time: '4 minutes ago',
              action: 'Forwarded to Google Review page',
              sentiment: '5 Stars selected',
            },
            {
              business: 'Blue Harbour Coffee Co.',
              time: '28 minutes ago',
              action: 'Forwarded to Google Review page',
              sentiment: '5 Stars selected',
            },
            {
              business: 'Apex Physio & Wellness',
              time: '1 hour ago',
              action: 'Customer feedback submitted & redirected',
              sentiment: '5 Stars selected',
            },
            {
              business: 'Blue Harbour Coffee Co.',
              time: '3 hours ago',
              action: 'Forwarded via WhatsApp link',
              sentiment: '4 Stars selected',
            },
          ].map((log, i) => (
            <div key={i} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
                <div>
                  <span className="font-semibold text-foreground">{log.business}</span>
                  <span className="text-muted-foreground"> — {log.action}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-right">
                <span className="hidden sm:inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                  {log.sentiment}
                </span>
                <span className="text-muted-foreground text-[11px]">{log.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Business Modal Dialog */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-semibold text-foreground">Add New Business Profile</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBusiness} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Business Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pine &amp; Oak Dental"
                  value={newBusinessName}
                  onChange={(e) => {
                    setNewBusinessName(e.target.value)
                    if (!newBusinessSlug) {
                      setNewBusinessSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'))
                    }
                  }}
                  className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Category / Industry
                </label>
                <input
                  type="text"
                  placeholder="e.g. Healthcare, Dental, Hospitality"
                  value={newBusinessCategory}
                  onChange={(e) => setNewBusinessCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Page URL Slug
                </label>
                <div className="mt-1.5 flex items-center rounded-md border bg-muted/40 px-2.5">
                  <span className="text-xs text-muted-foreground">reviewnest.com/</span>
                  <input
                    type="text"
                    placeholder="my-business"
                    value={newBusinessSlug}
                    onChange={(e) => setNewBusinessSlug(e.target.value)}
                    className="w-full bg-transparent py-2 pl-1 text-xs text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Google Review Destination URL
                </label>
                <input
                  type="url"
                  placeholder="https://g.page/r/..."
                  value={newBusinessGoogleUrl}
                  onChange={(e) => setNewBusinessGoogleUrl(e.target.value)}
                  className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs"
                >
                  Create Business
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
