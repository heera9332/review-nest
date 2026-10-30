'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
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
  AlertCircle,
  Edit2,
  Globe,
  LayoutGrid,
  List,
  X,
  Share2,
  ArrowRight,
  Filter,
} from 'lucide-react'
import type { BusinessFormData } from '@/components/businesses/BusinessFormModal'
import {
  getPublicBusinessUrl,
  getPublicEmbedUrl,
  getPublicDisplayHost,
} from '@/lib/site-url'

export type BusinessItem = BusinessFormData

export function BusinessesPageClient({
  initialBusinesses = [],
}: {
  initialBusinesses: BusinessItem[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [businesses, setBusinesses] = useState<BusinessItem[]>(initialBusinesses)
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)

  // Modals state (QR code and Embed modal)
  const [qrModalBusiness, setQrModalBusiness] = useState<BusinessItem | null>(null)
  const [embedModalBusiness, setEmbedModalBusiness] = useState<BusinessItem | null>(null)
  const [embedCopied, setEmbedCopied] = useState(false)

  // Listen to searchParams (e.g. ?action=create or ?edit=...)
  useEffect(() => {
    const action = searchParams.get('action')
    const editId = searchParams.get('edit')

    if (action === 'create') {
      router.push('/dashboard/businesses/new')
    } else if (editId) {
      router.push(`/dashboard/businesses/${editId}/edit`)
    }
  }, [searchParams, router])

  const handleCopyLink = (slug: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    navigator.clipboard?.writeText?.(getPublicBusinessUrl(slug))
    setCopiedSlug(slug)
    setTimeout(() => setCopiedSlug(null), 2000)
  }

  const handleCopyEmbed = () => {
    if (!embedModalBusiness) return
    const snippet = `<iframe src="${getPublicEmbedUrl(embedModalBusiness.slug)}" width="100%" height="480" frameborder="0" style="border:0; border-radius:12px; overflow:hidden;"></iframe>`
    navigator.clipboard?.writeText?.(snippet)
    setEmbedCopied(true)
    setTimeout(() => setEmbedCopied(false), 2000)
  }

  // Filtered businesses
  const filteredBusinesses = businesses.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.category && b.category.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Active' && b.status === 'active') ||
      (statusFilter === 'Inactive' && b.status !== 'active')

    const matchesCategory =
      categoryFilter === 'All' ||
      (b.category && b.category.toLowerCase() === categoryFilter.toLowerCase())

    return matchesSearch && matchesStatus && matchesCategory
  })

  // Unique categories list for filter
  const categories = Array.from(
    new Set(businesses.map((b) => b.category).filter(Boolean))
  ) as string[]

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
            Businesses
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, configure, and monitor your branded customer review pages and Google Review destinations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View mode toggle (Grid vs Table) */}
          <div className="hidden sm:inline-flex rounded-lg border bg-background p-1 text-muted-foreground">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition ${
                viewMode === 'grid'
                  ? 'bg-muted text-foreground shadow-2xs'
                  : 'hover:text-foreground'
              }`}
              title="Grid card view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition ${
                viewMode === 'table'
                  ? 'bg-muted text-foreground shadow-2xs'
                  : 'hover:text-foreground'
              }`}
              title="Table view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <Link
            href="/dashboard/businesses/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Business
          </Link>
        </div>
      </div>

      {/* Summary Stat Pills with Real Internal Analytics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Total Customer Views */}
        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Page Views</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-foreground">{totalViews}</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                ({totalQrScans} QR)
              </span>
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Globe className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 2: Directed to Google Reviews */}
        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Sent to Google</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-foreground">{totalGoogleClicks}</span>
              <span className="text-[11px] text-emerald-600 font-medium">
                ({avgConversionRate}%)
              </span>
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 3: Registered Profiles */}
        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Registered Profiles</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-foreground">{businesses.length}</span>
              <span className="text-[11px] text-emerald-600 font-medium">
                ({activeCount} Active)
              </span>
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 4: Google Destinations Connected */}
        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Google Destinations</p>
            <p className="mt-1 text-xl font-bold text-foreground">
              {googleConnectedCount}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                ({businesses.length ? Math.round((googleConnectedCount / businesses.length) * 100) : 0}%)
              </span>
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search and Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, slug, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8.5 w-full rounded-md border bg-background pl-8 pr-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter */}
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

          {/* Category filter */}
          {categories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 rounded-md border bg-background px-2.5 text-xs text-foreground focus:outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Content Area */}
      {businesses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card p-12 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-3">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No businesses added yet</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            Create your first business profile to get a dedicated public review link, QR code, and Google redirect.
          </p>
          <Link
            href="/dashboard/businesses/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
          >
            <Plus className="h-4 w-4" />
            Create Your First Business
          </Link>
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-xs text-muted-foreground shadow-xs">
          No businesses match your current search or filter criteria.
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredBusinesses.map((b) => (
            <div
              key={b.id}
              className="group flex flex-col justify-between rounded-xl border bg-card p-5 shadow-xs transition hover:border-border/80 hover:shadow-sm"
            >
              <div>
                {/* Card Top: Logo & Status */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 font-bold text-indigo-700 text-sm">
                      {b.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm tracking-tight">{b.name}</h3>
                      <span className="text-[11px] text-muted-foreground capitalize">
                        {b.category || 'General Business'}
                      </span>
                    </div>
                  </div>

                  {b.status === 'active' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground border">
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                      Inactive
                    </span>
                  )}
                </div>

                {/* Slug link display */}
                <div className="mt-4 rounded-lg bg-muted/50 p-2.5 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[11px] font-medium">Public URL:</span>
                    <button
                      type="button"
                      onClick={(e) => handleCopyLink(b.slug, e)}
                      className="inline-flex items-center gap-1 text-[11px] text-foreground hover:text-indigo-600 font-medium"
                    >
                      {copiedSlug === b.slug ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-foreground truncate">
                    {getPublicDisplayHost()}/{b.slug}
                  </p>
                </div>

                {/* Google status & Internal Stats */}
                <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t">
                  <span className="text-muted-foreground text-[11px]">Google Reviews:</span>
                  {b.googleReviewUrl ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-600">
                      <AlertCircle className="h-3 w-3" />
                      URL missing
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] pt-2 border-t border-dashed">
                  <span className="text-muted-foreground">Activity:</span>
                  <span className="font-semibold text-foreground">
                    {b.stats?.views || 0} views •{' '}
                    <span className="text-emerald-600">{b.stats?.googleClicks || 0} sent</span>
                  </span>
                </div>
              </div>

              {/* Bottom Actions Bar */}
              <div className="mt-5 grid grid-cols-4 gap-1.5 pt-3 border-t">
                <a
                  href={getPublicBusinessUrl(b.slug)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition"
                  title="View live review page"
                >
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  <span className="hidden sm:inline">Visit</span>
                </a>

                <button
                  type="button"
                  onClick={() => setQrModalBusiness(b)}
                  className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition"
                  title="View QR Code"
                >
                  <QrCode className="h-3 w-3 text-muted-foreground" />
                  <span className="hidden sm:inline">QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmbedModalBusiness(b)
                    setEmbedCopied(false)
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition"
                  title="Generate embed snippet"
                >
                  <Code2 className="h-3 w-3 text-muted-foreground" />
                  <span className="hidden sm:inline">Embed</span>
                </button>

                <Link
                  href={`/dashboard/businesses/${b.id}/edit`}
                  className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition"
                  title="Edit business configuration"
                >
                  <Edit2 className="h-3 w-3 text-muted-foreground" />
                  <span className="hidden sm:inline">Edit</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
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
                  Review Page URL
                </th>
                <th scope="col" className="hidden sm:table-cell px-3 py-3">
                  Google Destination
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

                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                      <span className="rounded bg-muted px-1.5 py-0.5">/{b.slug}</span>
                      <a
                        href={getPublicBusinessUrl(b.slug)}
                        target="_blank"
                        rel="noreferrer"
                        title="Visit review page"
                        className="hover:text-primary"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </td>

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

                  {/* Internal Performance Stats */}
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

                  <td className="px-3 py-3.5 text-right pr-4 sm:pr-6">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(b.slug)}
                        className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted shadow-2xs transition"
                        title="Copy public link"
                      >
                        {copiedSlug === b.slug ? (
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
                        onClick={() => setQrModalBusiness(b)}
                        className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted shadow-2xs transition"
                        title="View QR Code"
                      >
                        <QrCode className="h-3 w-3 text-muted-foreground" />
                        <span>QR</span>
                      </button>

                      <Link
                        href={`/dashboard/businesses/${b.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted shadow-2xs transition"
                        title="Edit business configuration"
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


      {/* QR CODE PREVIEW MODAL */}
      {qrModalBusiness && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-xl border bg-background p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-foreground">QR Code Preview</h3>
              </div>
              <button
                type="button"
                onClick={() => setQrModalBusiness(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="relative flex h-36 w-36 items-center justify-center rounded-xl border bg-white p-2.5 shadow-xs">
                <div className="grid grid-cols-5 gap-1.5 w-full h-full p-1">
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
              <h4 className="mt-3 text-sm font-semibold text-foreground">{qrModalBusiness.name}</h4>
              <p className="font-mono text-xs text-muted-foreground mt-0.5">
                {getPublicDisplayHost()}/{qrModalBusiness.slug}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
                <span>{qrModalBusiness.stats?.views || 0} views</span>
                <span>•</span>
                <span className="text-indigo-600 font-medium">
                  {qrModalBusiness.stats?.qrScans || 0} QR scans
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleCopyLink(`${qrModalBusiness.slug}?source=qr`)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted shadow-2xs transition"
              >
                {copiedSlug === `${qrModalBusiness.slug}?source=qr` || copiedSlug === qrModalBusiness.slug ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Copied QR Destination URL</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Copy QR URL</span>
                  </>
                )}
              </button>

              <a
                href={`${getPublicBusinessUrl(qrModalBusiness.slug)}?source=qr`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
              >
                <span>Open Public Page (as QR Scan)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* EMBED CODE MODAL */}
      {embedModalBusiness && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-foreground">Embed Widget Code</h3>
              </div>
              <button
                type="button"
                onClick={() => setEmbedModalBusiness(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              Paste this responsive snippet into your website (WordPress, Webflow, custom HTML) to collect reviews for{' '}
              <strong className="text-foreground">{embedModalBusiness.name}</strong>.
            </p>

            <div className="mt-3 rounded-lg border bg-muted/60 p-3 font-mono text-[11px] text-muted-foreground break-all">
              {`<iframe src="${getPublicEmbedUrl(embedModalBusiness.slug)}" width="100%" height="480" frameborder="0" style="border:0; border-radius:12px; overflow:hidden;"></iframe>`}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmbedModalBusiness(null)}
                className="rounded-lg border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyEmbed}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
              >
                {embedCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-white" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-white" />
                    <span>Copy Embed Code</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
