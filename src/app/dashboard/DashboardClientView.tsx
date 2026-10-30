'use client'

import React, { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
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

export type BusinessItem = BusinessFormData

export interface DashboardStats {
  totalViews: number
  totalGoogleClicks: number
  totalQrScans: number
  totalBusinesses: number
  activeCount: number
  googleConnectedCount: number
  avgConversionRate: number
}

export interface DashboardClientViewProps {
  initialBusinesses?: BusinessItem[]
  pagination?: PaginationInfo
  stats?: DashboardStats
  initialSearchQuery?: string
  initialStatusFilter?: string
}

export function DashboardClientView({
  initialBusinesses = [],
  pagination = {
    page: 1,
    limit: 5,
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
  initialSearchQuery = '',
  initialStatusFilter = 'all',
}: DashboardClientViewProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [searchQuery, setSearchQuery] = useState(initialSearchQuery)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [selectedEmbedBusiness, setSelectedEmbedBusiness] = useState<BusinessItem | null>(
    initialBusinesses[0] || null,
  )

  // Modals state (QR code and Embed modal)
  const [qrModalBusiness, setQrModalBusiness] = useState<BusinessItem | null>(null)
  const [embedModalBusiness, setEmbedModalBusiness] = useState<BusinessItem | null>(null)
  const [embedCopied, setEmbedCopied] = useState(false)
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)

  // Keep search input in sync if URL changes externally
  useEffect(() => {
    setSearchQuery(initialSearchQuery)
  }, [initialSearchQuery])

  // Keep selected embed business in sync
  useEffect(() => {
    if (!selectedEmbedBusiness && initialBusinesses.length > 0) {
      setSelectedEmbedBusiness(initialBusinesses[0])
    } else if (
      selectedEmbedBusiness &&
      !initialBusinesses.some((b) => b.id === selectedEmbedBusiness.id) &&
      initialBusinesses.length > 0
    ) {
      setSelectedEmbedBusiness(initialBusinesses[0])
    }
  }, [initialBusinesses, selectedEmbedBusiness])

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

  // Page change handler
  const handlePageChange = (newPage: number) => {
    updateQuery({ page: newPage })
  }

  // Limit change handler
  const handleLimitChange = (newLimit: number) => {
    updateQuery({ limit: newLimit, page: 1 })
  }

  // Status filter handler
  const handleStatusChange = (newStatus: 'all' | 'active' | 'inactive') => {
    updateQuery({ status: newStatus === 'all' ? null : newStatus, page: 1 })
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    updateQuery({ q: null, search: null, status: null, page: 1 })
  }

  const handleCopyLink = (slug?: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (!slug) return
    navigator.clipboard?.writeText?.(getPublicBusinessUrl(slug))
    setCopiedSlug(slug)
    setTimeout(() => setCopiedSlug(null), 2000)
  }

  const handleCopyEmbed = () => {
    if (!selectedEmbedBusiness) return
    const snippet = `<iframe src="${getPublicEmbedUrl(selectedEmbedBusiness.slug)}" width="100%" height="480" frameborder="0"></iframe>`
    navigator.clipboard?.writeText?.(snippet)
    setEmbedCopied(true)
    setTimeout(() => setEmbedCopied(false), 2000)
  }

  const currentStatus = (searchParams.get('status')?.toLowerCase() || 'all') as
    'all' | 'active' | 'inactive'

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

      {/* Overview Stat Cards with Internal Metrics across all businesses */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Stat 1: Total Customer Visits */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Page Views</span>
            <Globe className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {stats.totalViews}
            </span>
            <span className="text-xs font-medium text-indigo-600">{stats.totalQrScans} via QR</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Total customer visits across profiles
          </p>
        </div>

        {/* Stat 2: Directed to Google */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Sent to Google</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {stats.totalGoogleClicks}
            </span>
            <span className="text-xs font-medium text-emerald-600">
              {stats.avgConversionRate}% rate
            </span>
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
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {stats.totalBusinesses}
            </span>
            <span className="text-xs font-medium text-emerald-600">{stats.activeCount} Active</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Registered vendor profiles</p>
        </div>

        {/* Stat 4: Google Destinations Connected */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">
              Google Destinations
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {stats.googleConnectedCount}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              {stats.totalBusinesses
                ? `${Math.round((stats.googleConnectedCount / stats.totalBusinesses) * 100)}% linked`
                : '0%'}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Configured Google Review destinations
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Businesses Table with Server-Side Pagination */}
        <div
          id="businesses"
          className="lg:col-span-8 rounded-xl border bg-card shadow-xs overflow-hidden flex flex-col justify-between"
        >
          <div>
            {/* Table Toolbar */}
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/30">
              <div className="flex items-center gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">Business Profiles</h2>
                  <p className="text-xs text-muted-foreground">
                    {pagination.totalDocs > 0 ? (
                      <>
                        Page {pagination.page} of {pagination.totalPages} ({pagination.totalDocs}{' '}
                        total)
                      </>
                    ) : (
                      'No matching profiles'
                    )}
                  </p>
                </div>
                {isPending && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground ml-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                    <span className="text-[11px]">Loading...</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search name, slug..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 w-44 sm:w-52 rounded-md border bg-background pl-8 pr-7 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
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

                {/* Status filter toggle */}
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
              </div>
            </div>

            {/* Content Display */}
            {stats.totalBusinesses === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-3">
                  <Building2 className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  No businesses registered yet
                </h3>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                  Get started by creating your first business profile to generate your branded
                  review page and QR code.
                </p>
                <Link
                  href="/dashboard/businesses/new"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
                >
                  <Plus className="h-4 w-4" />
                  Create Business
                </Link>
              </div>
            ) : initialBusinesses.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 text-center text-xs text-muted-foreground space-y-3">
                <p>No businesses match your current search or filter query.</p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted shadow-2xs transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              </div>
            ) : (
              <div
                className={`overflow-x-auto transition-opacity ${isPending ? 'opacity-60' : 'opacity-100'}`}
              >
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
                    {initialBusinesses.map((b) => (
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
                            <span className="text-[11px] text-muted-foreground italic">
                              Missing URL
                            </span>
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
                                      <span className="text-emerald-600 font-medium">
                                        Copied Link
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                                      <span>Copy Public Link</span>
                                    </>
                                  )}
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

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
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination Controls at the bottom of the table */}
          {pagination.totalDocs > 0 && (
            <PaginationControls
              pagination={pagination}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              limitOptions={[5, 10, 20]}
              itemLabel="profiles"
              disabled={isPending}
            />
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
                  <strong className="text-foreground">{selectedEmbedBusiness.name}</strong> onto
                  your website.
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

              {/* Real Scannable QR Code Preview & Download */}
              <BusinessQrCode
                slug={selectedEmbedBusiness.slug}
                businessName={selectedEmbedBusiness.name}
                stats={selectedEmbedBusiness.stats}
                variant="card"
              />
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
