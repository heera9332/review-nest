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
  CheckCircle2,
  Edit2,
  Globe,
  X,
} from 'lucide-react'

import type { BusinessFormData } from '@/components/businesses/BusinessFormModal'
import {
  getPublicBusinessUrl,
  getPublicEmbedUrl,
  getPublicDisplayHost,
} from '@/lib/site-url'

export type BusinessItem = BusinessFormData

export function DashboardClientView({
  initialBusinesses = [],
}: {
  initialBusinesses: BusinessItem[]
}) {
  const [businesses, setBusinesses] = useState<BusinessItem[]>(initialBusinesses)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [selectedEmbedBusiness, setSelectedEmbedBusiness] = useState<BusinessItem | null>(
    businesses[0] || null
  )
  const [embedCopied, setEmbedCopied] = useState(false)

  const handleCopyLink = (id?: string, slug?: string) => {
    if (!id || !slug) return
    navigator.clipboard?.writeText?.(getPublicBusinessUrl(slug))
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCopyEmbed = () => {
    if (!selectedEmbedBusiness) return
    const snippet = `<iframe src="${getPublicEmbedUrl(selectedEmbedBusiness.slug)}" width="100%" height="480" frameborder="0"></iframe>`
    navigator.clipboard?.writeText?.(snippet)
    setEmbedCopied(true)
    setTimeout(() => setEmbedCopied(false), 2000)
  }

  const filteredBusinesses = businesses.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.category && b.category.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Active' && b.status === 'active') ||
      (statusFilter === 'Inactive' && b.status !== 'active')

    return matchesSearch && matchesStatus
  })

  const activeCount = businesses.filter((b) => b.status === 'active').length
  const googleConnectedCount = businesses.filter((b) => Boolean(b.googleReviewUrl)).length

  // Aggregated internal statistics
  const totalViews = businesses.reduce((acc, b) => acc + (b.stats?.views || 0), 0)
  const totalGoogleClicks = businesses.reduce((acc, b) => acc + (b.stats?.googleClicks || 0), 0)
  const totalQrScans = businesses.reduce((acc, b) => acc + (b.stats?.qrScans || 0), 0)
  const avgConversionRate =
    totalViews > 0 ? Math.round((totalGoogleClicks / totalViews) * 100) : 0

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Businesses &amp; Reviews
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your customer review pages, direct Google review destinations, and sharing links.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/businesses/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Business
          </Link>
        </div>
      </div>

      {/* Overview Stat Cards with Internal Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Stat 1: Total Customer Visits */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Page Views</span>
            <Globe className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{totalViews}</span>
            <span className="text-xs font-medium text-indigo-600">{totalQrScans} via QR</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Total customer visits across profiles</p>
        </div>

        {/* Stat 2: Directed to Google */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Sent to Google</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{totalGoogleClicks}</span>
            <span className="text-xs font-medium text-emerald-600">{avgConversionRate}% rate</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Customers directed to Google Reviews</p>
        </div>

        {/* Stat 3: Registered Profiles */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">My Businesses</span>
            <Building2 className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{businesses.length}</span>
            <span className="text-xs font-medium text-emerald-600">{activeCount} Active</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Registered vendor profiles</p>
        </div>

        {/* Stat 4: Google Destinations Connected */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Google Destinations</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{googleConnectedCount}</span>
            <span className="text-xs font-medium text-muted-foreground">
              {businesses.length ? `${Math.round((googleConnectedCount / businesses.length) * 100)}% linked` : '0%'}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Configured Google Review destinations</p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Businesses Table */}
        <div id="businesses" className="lg:col-span-8 rounded-xl border bg-card shadow-xs overflow-hidden">
          {/* Table Toolbar */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/30">
            <div>
              <h2 className="text-base font-semibold text-foreground">Business Profiles</h2>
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
                  placeholder="Search by name or slug..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 w-44 sm:w-56 rounded-md border bg-background pl-8 pr-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Status filter toggle */}
              <div className="inline-flex rounded-md border bg-background p-0.5 text-xs">
                {(['All', 'Active', 'Inactive'] as const).map((filter) => (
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
          {businesses.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-3">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">No businesses registered yet</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                Get started by creating your first business profile to generate your branded review page and QR code.
              </p>
              <Link
                href="/dashboard/businesses/new"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
              >
                <Plus className="h-4 w-4" />
                Create Business
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th scope="col" className="py-3 pl-4 pr-3 sm:pl-6">
                      Business Name
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Review Page URL
                    </th>
                    <th scope="col" className="hidden sm:table-cell px-3 py-3">
                      Google Dest.
                    </th>
                    <th scope="col" className="hidden md:table-cell px-3 py-3">
                      Performance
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
                            <div className="text-[11px] text-muted-foreground capitalize">
                              {b.category || 'General'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-3 py-3.5">
                        {b.status === 'active' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground border">
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Public URL */}
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                          <span className="rounded bg-muted px-1.5 py-0.5">/{b.slug}</span>
                          <a
                            href={getPublicBusinessUrl(b.slug)}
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
                        {b.googleReviewUrl ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-foreground font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            Connected
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic">Missing URL</span>
                        )}
                      </td>

                      {/* Performance Stats */}
                      <td className="hidden md:table-cell px-3 py-3.5">
                        <div className="flex flex-col text-[11px]">
                          <span className="font-semibold text-foreground">
                            {b.stats?.views || 0}{' '}
                            <span className="font-normal text-muted-foreground">views</span>
                          </span>
                          <span className="text-muted-foreground">
                            {b.stats?.googleClicks || 0} to Google
                          </span>
                        </div>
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
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedEmbedBusiness(b)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium shadow-2xs transition ${
                              selectedEmbedBusiness?.id === b.id
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                : 'bg-background text-foreground hover:bg-muted'
                            }`}
                            title="Select for embed preview"
                          >
                            <Code2 className="h-3 w-3" />
                            <span>Embed</span>
                          </button>

                          <Link
                            href={`/dashboard/businesses/${b.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted shadow-2xs transition"
                            title="Edit business details"
                          >
                            <Edit2 className="h-3 w-3 text-muted-foreground" />
                            <span>Edit</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Embed Snippet & QR Code */}
        <div className="lg:col-span-4 space-y-6">
          {selectedEmbedBusiness ? (
            <>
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
                  <strong className="text-foreground">{selectedEmbedBusiness.name}</strong> onto your website.
                </p>

                <div className="mt-3.5 rounded-lg border bg-muted/60 p-3 font-mono text-[11px] text-muted-foreground break-all">
                  {`<iframe src="${getPublicEmbedUrl(selectedEmbedBusiness.slug)}" width="100%" height="480" frameborder="0"></iframe>`}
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

              {/* QR Code Preview */}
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
                  <div className="mt-2 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {selectedEmbedBusiness.stats?.views || 0} views
                    </span>
                    <span>•</span>
                    <span className="font-medium text-emerald-600">
                      {selectedEmbedBusiness.stats?.googleClicks || 0} sent
                    </span>
                  </div>
                </div>

                <a
                  href={`${getPublicBusinessUrl(selectedEmbedBusiness.slug)}?source=qr`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
                >
                  <span>Test Public Page (via QR)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </>
          ) : (
            <div className="rounded-xl border bg-card p-5 shadow-xs text-center text-xs text-muted-foreground">
              Select or create a business to preview its embed code and QR code.
            </div>
          )}
        </div>
      </div>

    </div>
  )
}
