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

export interface BusinessItem {
  id: string
  name: string
  category?: string
  slug: string
  status: string
  googleReviewUrl?: string
  logoUrl?: string
  updatedAt?: string
}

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

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBusiness, setEditingBusiness] = useState<BusinessItem | null>(null)
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState('')
  const [formSlug, setFormSlug] = useState('')
  const [formGoogleUrl, setFormGoogleUrl] = useState('')
  const [formStatus, setFormStatus] = useState('active')

  const handleCopyLink = (id: string, slug: string) => {
    navigator.clipboard?.writeText?.(`https://reviewnest.com/${slug}`)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCopyEmbed = () => {
    if (!selectedEmbedBusiness) return
    const snippet = `<iframe src="https://reviewnest.com/embed/${selectedEmbedBusiness.slug}" width="100%" height="480" frameborder="0" style="border:0; border-radius:12px; overflow:hidden;"></iframe>`
    navigator.clipboard?.writeText?.(snippet)
    setEmbedCopied(true)
    setTimeout(() => setEmbedCopied(false), 2000)
  }

  const openCreateModal = () => {
    setEditingBusiness(null)
    setFormName('')
    setFormCategory('General Business')
    setFormSlug('')
    setFormGoogleUrl('')
    setFormStatus('active')
    setIsModalOpen(true)
  }

  const openEditModal = (b: BusinessItem) => {
    setEditingBusiness(b)
    setFormName(b.name)
    setFormCategory(b.category || 'General Business')
    setFormSlug(b.slug)
    setFormGoogleUrl(b.googleReviewUrl || '')
    setFormStatus(b.status || 'active')
    setIsModalOpen(true)
  }

  const handleSaveBusiness = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) return

    const slug = formSlug.trim() || formName.toLowerCase().replace(/[^a-z0-9]/g, '-')

    if (editingBusiness) {
      const updatedList = businesses.map((b) =>
        b.id === editingBusiness.id
          ? {
              ...b,
              name: formName.trim(),
              category: formCategory.trim(),
              slug,
              googleReviewUrl: formGoogleUrl.trim() || undefined,
              status: formStatus,
            }
          : b
      )
      setBusinesses(updatedList)
      if (selectedEmbedBusiness?.id === editingBusiness.id) {
        setSelectedEmbedBusiness({
          ...selectedEmbedBusiness,
          name: formName.trim(),
          category: formCategory.trim(),
          slug,
          googleReviewUrl: formGoogleUrl.trim() || undefined,
          status: formStatus,
        })
      }
    } else {
      const newBusiness: BusinessItem = {
        id: `biz-${Date.now()}`,
        name: formName.trim(),
        category: formCategory.trim(),
        slug,
        status: formStatus,
        googleReviewUrl: formGoogleUrl.trim() || undefined,
        updatedAt: new Date().toISOString(),
      }
      setBusinesses([newBusiness, ...businesses])
      if (!selectedEmbedBusiness) {
        setSelectedEmbedBusiness(newBusiness)
      }
    }

    setIsModalOpen(false)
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

  return (
    <div className="space-y-8">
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
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Business
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Stat 1 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">My Businesses</span>
            <Building2 className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{businesses.length}</span>
            <span className="text-xs font-medium text-emerald-600">{activeCount} Active</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Managed under your vendor account</p>
        </div>

        {/* Stat 2 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Google Review Links</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{googleConnectedCount}</span>
            <span className="text-xs font-medium text-muted-foreground">
              {businesses.length ? `${Math.round((googleConnectedCount / businesses.length) * 100)}% connected` : '0%'}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Direct Google destination URLs configured</p>
        </div>

        {/* Stat 3 */}
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Public Review Pages</span>
            <Globe className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{activeCount}</span>
            <span className="text-xs font-medium text-indigo-600">Live</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Active endpoints accepting customer feedback</p>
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
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
              >
                <Plus className="h-4 w-4" />
                Create Business
              </button>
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
                        {b.googleReviewUrl ? (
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

                          <button
                            type="button"
                            onClick={() => openEditModal(b)}
                            className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted shadow-2xs transition"
                            title="Edit business details"
                          >
                            <Edit2 className="h-3 w-3 text-muted-foreground" />
                            <span>Edit</span>
                          </button>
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
                </div>

                <a
                  href={`https://reviewnest.com/${selectedEmbedBusiness.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
                >
                  <span>Test Public Page</span>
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

      {/* Add / Edit Business Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-semibold text-foreground">
                {editingBusiness ? 'Edit Business Profile' : 'Add New Business Profile'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBusiness} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Business Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pine &amp; Oak Dental"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value)
                    if (!editingBusiness && !formSlug) {
                      setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'))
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
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Review Page URL Slug *
                </label>
                <div className="mt-1.5 flex items-center rounded-md border bg-muted/40 px-2.5">
                  <span className="text-xs text-muted-foreground">reviewnest.com/</span>
                  <input
                    type="text"
                    required
                    placeholder="my-business"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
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
                  value={formGoogleUrl}
                  onChange={(e) => setFormGoogleUrl(e.target.value)}
                  className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground">
                  Status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs"
                >
                  {editingBusiness ? 'Save Changes' : 'Create Business'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
