'use client'

import React, { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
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
  Loader2,
  RotateCcw,
  MoreHorizontal,
  ShieldCheck,
  Clock,
  Layers,
  MessageSquareHeart,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { BusinessFormData } from '@/components/businesses/BusinessFormModal'
import { getPublicBusinessUrl, getPublicEmbedUrl, getPublicDisplayHost } from '@/lib/site-url'
import { BusinessQrCode } from '@/components/qr/BusinessQrCode'
import { PaginationControls, type PaginationInfo } from '@/components/ui/pagination-controls'
import { getCategoryLabel, type CategoryOption } from '@/lib/categories'

export type BusinessItem = BusinessFormData

export interface BusinessesOverviewStats {
  totalViews: number
  totalGoogleClicks: number
  totalQrScans: number
  totalBusinesses: number
  activeCount: number
  googleConnectedCount: number
  avgConversionRate: number
}

export interface BusinessesPageClientProps {
  initialBusinesses?: BusinessItem[]
  pagination?: PaginationInfo
  stats?: BusinessesOverviewStats
  categories?: CategoryOption[]
  isAdmin?: boolean
  canVerify?: boolean
  initialSearchQuery?: string
  initialStatusFilter?: string
  initialCategoryFilter?: string
  initialViewMode?: 'grid' | 'table'
}

export function BusinessesPageClient({
  initialBusinesses = [],
  pagination = {
    page: 1,
    limit: 6,
    totalDocs: initialBusinesses.length,
    totalPages: 1,
    hasPrevPage: false,
    hasNextPage: false,
  },
  stats = {
    totalViews: 0,
    totalGoogleClicks: 0,
    totalQrScans: 0,
    totalBusinesses: 0,
    activeCount: 0,
    googleConnectedCount: 0,
    avgConversionRate: 0,
  },
  categories = [],
  isAdmin = false,
  canVerify = isAdmin,
  initialSearchQuery = '',
  initialStatusFilter = 'all',
  initialCategoryFilter = 'All',
  initialViewMode = 'grid',
}: BusinessesPageClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [viewMode, setViewMode] = useState<'grid' | 'table'>(initialViewMode)
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery)
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)
  const [businesses, setBusinesses] = useState<BusinessItem[]>(initialBusinesses)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  useEffect(() => {
    setBusinesses(initialBusinesses)
  }, [initialBusinesses])

  const handleToggleVerification = async (business: BusinessItem) => {
    if (!business.id) return
    setTogglingId(business.id)
    try {
      const newStatus = !business.isVerified
      const res = await fetch(`/api/businesses/${business.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVerified: newStatus }),
      })
      if (!res.ok) {
        throw new Error('Failed to update verification status')
      }
      setBusinesses((prev) =>
        prev.map((b) => (b.id === business.id ? { ...b, isVerified: newStatus } : b)),
      )
      router.refresh()
    } catch (err) {
      console.error('Failed to toggle verification:', err)
    } finally {
      setTogglingId(null)
    }
  }

  // Modals state (QR code and Embed modal)
  const [qrModalBusiness, setQrModalBusiness] = useState<BusinessItem | null>(null)
  const [embedModalBusiness, setEmbedModalBusiness] = useState<BusinessItem | null>(null)
  const [embedCopied, setEmbedCopied] = useState(false)

  // Listen to searchParams (e.g. ?action=create, ?edit=..., or ?business=...)
  useEffect(() => {
    const action = searchParams.get('action')
    const editId = searchParams.get('edit')
    const businessSlug = searchParams.get('business')

    if (action === 'create') {
      router.push('/dashboard/businesses/new')
    } else if (editId) {
      router.push(`/dashboard/businesses/${editId}/edit`)
    } else if (businessSlug) {
      const match = initialBusinesses.find((b) => b.slug === businessSlug || b.id === businessSlug)
      if (match) {
        router.push(`/dashboard/businesses/${match.id}/edit`)
      }
    }
  }, [searchParams, router, initialBusinesses])

  // Sync external search param changes to local search input
  useEffect(() => {
    setSearchQuery(initialSearchQuery)
  }, [initialSearchQuery])

  // Helper to push URL query updates
  const updateQuery = (paramsToUpdate: Record<string, string | number | null | undefined>) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()))

    Object.entries(paramsToUpdate).forEach(([key, val]) => {
      if (val === null || val === undefined || val === '') {
        current.delete(key)
      } else {
        current.set(key, String(val))
      }
    })

    const search = current.toString()
    const query = search ? `?${search}` : ''

    startTransition(() => {
      router.replace(`${pathname}${query}`, { scroll: false })
    })
  }

  // Handle Search Input with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentQ = searchParams.get('q') || searchParams.get('search') || ''
      if (searchQuery.trim() !== currentQ.trim()) {
        updateQuery({ q: searchQuery.trim() || null, search: null, page: 1 })
      }
    }, 350)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const handlePageChange = (newPage: number) => {
    updateQuery({ page: newPage })
  }

  const handleLimitChange = (newLimit: number) => {
    updateQuery({ limit: newLimit, page: 1 })
  }

  const handleStatusChange = (newStatus: 'all' | 'active' | 'inactive') => {
    updateQuery({ status: newStatus === 'all' ? null : newStatus, page: 1 })
  }

  const handleCategoryChange = (newCategory: string) => {
    updateQuery({ category: newCategory === 'All' ? null : newCategory, page: 1 })
  }

  const handleViewModeToggle = (mode: 'grid' | 'table') => {
    setViewMode(mode)
    updateQuery({ view: mode })
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    updateQuery({ q: null, search: null, status: null, category: null, page: 1 })
  }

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

  const currentStatus = (searchParams.get('status')?.toLowerCase() || 'all') as
    'all' | 'active' | 'inactive'

  const currentCategory = searchParams.get('category') || 'All'

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Businesses
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, configure, and monitor your branded customer review pages and Google Review
            destinations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View mode toggle (Grid vs Table) */}
          <div className="hidden sm:inline-flex rounded-lg border bg-background p-1 text-muted-foreground">
            <button
              type="button"
              onClick={() => handleViewModeToggle('grid')}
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
              onClick={() => handleViewModeToggle('table')}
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

          {isAdmin && (
            <Link
              href="/dashboard/bulk-reviews"
              className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-xs font-semibold text-foreground shadow-2xs transition hover:bg-muted"
              title="Import multiple reviews using JSON or CSV"
            >
              <Layers className="h-4 w-4 text-muted-foreground" />
              <span>Bulk Reviews</span>
            </Link>
          )}

          <Link
            href="/dashboard/businesses/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Business
          </Link>
        </div>
      </div>

      {/* Summary Stat Pills with Real Internal Analytics across all businesses */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Total Customer Views */}
        <div className="rounded-xl border bg-card p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Page Views</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-foreground">{stats.totalViews}</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                ({stats.totalQrScans} QR)
              </span>
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Globe className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 2: Directed to Google Reviews */}
        <div className="rounded-xl border bg-card p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Sent to Google</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-foreground">{stats.totalGoogleClicks}</span>
              <span className="text-[11px] text-emerald-600 font-medium">
                ({stats.avgConversionRate}%)
              </span>
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 3: Registered Profiles */}
        <div className="rounded-xl border bg-card p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Registered Profiles</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-foreground">{stats.totalBusinesses}</span>
              <span className="text-[11px] text-emerald-600 font-medium">
                ({stats.activeCount} Active)
              </span>
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 4: Google Destinations Connected */}
        <div className="rounded-xl border bg-card p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Google Destinations</p>
            <p className="mt-1 text-xl font-bold text-foreground">
              {stats.googleConnectedCount}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                (
                {stats.totalBusinesses
                  ? Math.round((stats.googleConnectedCount / stats.totalBusinesses) * 100)
                  : 0}
                %)
              </span>
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search and Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 sm:p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, slug, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8.5 w-full rounded-md border bg-background pl-8 pr-7 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
              title="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPending && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mr-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              <span className="text-[11px]">Updating...</span>
            </div>
          )}

          {/* Status filter */}
          <div className="inline-flex rounded-md border bg-background p-0.5 text-xs">
            {(['all', 'active', 'inactive'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => handleStatusChange(filter)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize transition ${
                  currentStatus === filter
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
              aria-label="Filter by category"
              value={currentCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="h-8 rounded-md border bg-background px-2.5 text-xs text-foreground focus:outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Content Area */}
      {stats.totalBusinesses === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card p-12 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-3">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No businesses added yet</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            Create your first business profile to get a dedicated public review link, QR code, and
            Google redirect.
          </p>
          <Link
            href="/dashboard/businesses/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
          >
            <Plus className="h-4 w-4" />
            Create Your First Business
          </Link>
        </div>
      ) : businesses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border bg-card p-8 text-center text-xs text-muted-foreground shadow-xs space-y-3">
          <p>No businesses match your current search or filter criteria.</p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted shadow-2xs transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARDS VIEW WITH PAGINATION */
        <div className="space-y-6">
          <div
            className={`grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 transition-opacity ${isPending ? 'opacity-60' : 'opacity-100'}`}
          >
            {businesses.map((b) => (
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
                        <h3 className="font-semibold text-foreground text-sm tracking-tight">
                          {b.name}
                        </h3>
                        <span className="text-[11px] text-muted-foreground">
                          {getCategoryLabel(b.category) || 'General Business'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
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

                      {b.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 border border-blue-200">
                          <CheckCircle2 className="h-3 w-3 text-blue-600" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                          <Clock className="h-3 w-3 text-amber-600" />
                          Pending
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Slug link display */}
                  <div className="mt-4 rounded-lg bg-muted/50 p-2.5 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-medium">Public URL:</span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyLink(b.slug, e)}
                        className="inline-flex items-center gap-1 text-[11px] text-foreground hover:text-indigo-600 font-medium cursor-pointer"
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
                    <span>Visit</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setQrModalBusiness(b)}
                    className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition cursor-pointer"
                    title="View QR Code"
                  >
                    <QrCode className="h-3 w-3 text-muted-foreground" />
                    <span>QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEmbedModalBusiness(b)
                      setEmbedCopied(false)
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition cursor-pointer"
                    title="Generate embed snippet"
                  >
                    <Code2 className="h-3 w-3 text-muted-foreground" />
                    <span>Embed</span>
                  </button>

                  <Link
                    href={`/dashboard/businesses/${b.id}/edit`}
                    className="inline-flex items-center justify-center gap-1 rounded-md border bg-background py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition"
                    title="Edit business configuration"
                  >
                    <Edit2 className="h-3 w-3 text-muted-foreground" />
                    <span>Edit</span>
                  </Link>

                  {canVerify && (
                    <button
                      type="button"
                      disabled={togglingId === b.id}
                      onClick={() => handleToggleVerification(b)}
                      className={`inline-flex items-center justify-center gap-1 rounded-md border py-1.5 text-[11px] font-medium transition cursor-pointer ${
                        b.isVerified
                          ? 'bg-blue-50/50 text-blue-700 border-blue-200 hover:bg-blue-100'
                          : 'bg-amber-50/50 text-amber-700 border-amber-200 hover:bg-amber-100'
                      }`}
                      title={b.isVerified ? 'Click to revoke verification' : 'Click to verify business'}
                    >
                      {togglingId === b.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      <span>{b.isVerified ? 'Verified' : 'Verify'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Grid Pagination Bar */}
          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <PaginationControls
              pagination={pagination}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              limitOptions={[6, 12, 24]}
              itemLabel="businesses"
              disabled={isPending}
            />
          </div>
        </div>
      ) : (
        /* TABLE VIEW WITH PAGINATION */
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          <div
            className={`overflow-x-auto transition-opacity ${isPending ? 'opacity-60' : 'opacity-100'}`}
          >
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
                    Verification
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
                {businesses.map((b) => (
                  <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3.5 pl-4 pr-3 sm:pl-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 font-bold text-indigo-700 text-xs shrink-0">
                          {b.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <Link
                            href={`/dashboard/businesses/${b.id}/edit`}
                            className="font-semibold text-foreground hover:text-indigo-600 transition hover:underline"
                          >
                            {b.name}
                          </Link>
                          <div className="text-[11px] text-muted-foreground">
                            {getCategoryLabel(b.category) || 'General'}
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
                      {b.isVerified ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 border border-blue-200">
                          <CheckCircle2 className="h-3 w-3 text-blue-600" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200">
                          <Clock className="h-3 w-3 text-amber-600" />
                          Pending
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
                        <span className="text-[11px] text-muted-foreground italic">
                          Missing URL
                        </span>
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
                      <div className="flex items-center justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-muted hover:text-foreground shadow-2xs transition cursor-pointer"
                            title="Actions"
                            aria-label={`Actions for ${b.name}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            side="bottom"
                            sideOffset={4}
                            className="w-48 text-xs"
                          >
                            <DropdownMenuItem
                              render={<Link href={`/dashboard/businesses/${b.id}/edit`} />}
                            >
                              <Edit2 className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                              <span>Edit Details</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              render={
                                <a
                                  href={getPublicBusinessUrl(b.slug)}
                                  target="_blank"
                                  rel="noreferrer"
                                />
                              }
                            >
                              <ExternalLink className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                              <span>View Review Page</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem onClick={(e) => handleCopyLink(b.slug, e)}>
                              {copiedSlug === b.slug ? (
                                <>
                                  <Check className="mr-2 h-3.5 w-3.5 text-emerald-600" />
                                  <span className="text-emerald-600 font-medium">Copied Link</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                                  <span>Copy Public Link</span>
                                </>
                              )}
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            {isAdmin && (
                              <DropdownMenuItem
                                render={<Link href={`/dashboard/bulk-reviews?business=${b.id}`} />}
                              >
                                <Layers className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                                <span>Bulk Import Reviews</span>
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                              render={<Link href={`/dashboard/reviews?business=${b.id}`} />}
                            >
                              <MessageSquareHeart className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                              <span>Customer Feedback ({b.stats?.internalReviews || 0})</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem onClick={() => setQrModalBusiness(b)}>
                              <QrCode className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                              <span>View QR Code</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onClick={() => {
                                setEmbedModalBusiness(b)
                                setEmbedCopied(false)
                              }}
                            >
                              <Code2 className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                              <span>Embed Snippet</span>
                            </DropdownMenuItem>

                            {canVerify && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  disabled={togglingId === b.id}
                                  onClick={() => handleToggleVerification(b)}
                                  className={b.isVerified ? 'text-amber-700' : 'text-blue-700 font-medium'}
                                >
                                  {togglingId === b.id ? (
                                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                                  )}
                                  <span>{b.isVerified ? 'Revoke Verification' : 'Verify Business'}</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Pagination Bar */}
          <PaginationControls
            pagination={pagination}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            limitOptions={[10, 20, 50]}
            itemLabel="businesses"
            disabled={isPending}
          />
        </div>
      )}

      {/* REAL SCANNABLE QR CODE MODAL */}
      {qrModalBusiness && (
        <BusinessQrCode
          slug={qrModalBusiness.slug}
          businessName={qrModalBusiness.name}
          stats={qrModalBusiness.stats}
          variant="modal"
          onClose={() => setQrModalBusiness(null)}
        />
      )}

      {/* EMBED CODE MODAL */}
      {embedModalBusiness && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-[calc(100vw-2rem)] sm:max-w-md rounded-xl border bg-background p-4 sm:p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-foreground">Embed Widget Code</h3>
              </div>
              <button
                type="button"
                onClick={() => setEmbedModalBusiness(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              Paste this responsive snippet into your website (WordPress, Webflow, custom HTML) to
              collect reviews for{' '}
              <strong className="text-foreground">{embedModalBusiness.name}</strong>.
            </p>

            <div className="mt-3 rounded-lg border bg-muted/60 p-3 font-mono text-[11px] text-muted-foreground break-all">
              {`<iframe src="${getPublicEmbedUrl(embedModalBusiness.slug)}" width="100%" height="480" frameborder="0" style="border:0; border-radius:12px; overflow:hidden;"></iframe>`}
            </div>

            <div className="mt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmbedModalBusiness(null)}
                className="w-full sm:w-auto rounded-lg border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer text-center"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyEmbed}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition cursor-pointer"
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
