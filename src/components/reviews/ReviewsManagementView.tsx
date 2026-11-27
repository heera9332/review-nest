'use client'

import React, { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import {
  MessageSquareHeart,
  Star,
  Search,
  X,
  Loader2,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  Phone,
  User,
  Building2,
  RotateCcw,
} from 'lucide-react'
import { PaginationControls, type PaginationInfo } from '@/components/ui/pagination-controls'

export interface ReviewItem {
  id: string
  businessId: string
  businessName: string
  businessSlug: string
  rating: number
  feedback: string
  customerName?: string
  customerEmail?: string
  customerPhone?: string
  source: string
  locale?: string
  status: 'new' | 'reviewed' | 'resolved'
  ownerNotes?: string
  createdAt: string
}

export interface ReviewBusinessOption {
  id: string
  name: string
  slug: string
}

export interface ReviewsOverviewStats {
  totalReviews: number
  newCount: number
  resolvedCount: number
  avgRating: string
}

export interface ReviewsManagementViewProps {
  initialReviews: ReviewItem[]
  businesses: ReviewBusinessOption[]
  pagination: PaginationInfo
  stats: ReviewsOverviewStats
  initialSearchQuery?: string
  initialStatusFilter?: string
  initialBusinessFilter?: string
  initialRatingFilter?: string
}

const STATUS_BADGE_MAP: Record<ReviewItem['status'], string> = {
  new: 'bg-amber-50 text-amber-800 border-amber-200',
  reviewed: 'bg-blue-50 text-blue-700 border-blue-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

export function ReviewsManagementView({
  initialReviews,
  businesses,
  pagination,
  stats,
  initialSearchQuery = '',
  initialStatusFilter = 'all',
  initialBusinessFilter = 'all',
  initialRatingFilter = 'all',
}: ReviewsManagementViewProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews)
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null)
  const [notesDraft, setNotesDraft] = useState<string>('')

  useEffect(() => {
    setReviews(initialReviews)
  }, [initialReviews])

  useEffect(() => {
    setSearchQuery(initialSearchQuery)
  }, [initialSearchQuery])

  const updateQuery = (paramsToUpdate: Record<string, string | number | null | undefined>) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()))
    Object.entries(paramsToUpdate).forEach(([key, val]) => {
      if (val === null || val === undefined || val === '' || val === 'all') {
        current.delete(key)
      } else {
        current.set(key, String(val))
      }
    })
    const query = current.toString() ? `?${current.toString()}` : ''
    startTransition(() => {
      router.replace(`${pathname}${query}`, { scroll: false })
    })
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      const currentQ = searchParams.get('q') || ''
      if (searchQuery.trim() !== currentQ.trim()) {
        updateQuery({ q: searchQuery.trim() || null, page: 1 })
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleStatusUpdate = async (reviewId: string, newStatus: ReviewItem['status']) => {
    setUpdatingId(reviewId)
    try {
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error('Failed to update status')
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status: newStatus } : r)),
      )
      router.refresh()
    } catch (err) {
      console.error('Failed to update review status:', err)
    } finally {
      setUpdatingId(null)
    }
  }

  const handleSaveNotes = async (reviewId: string) => {
    setUpdatingId(reviewId)
    try {
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerNotes: notesDraft.trim() }),
      })
      if (!res.ok) throw new Error('Failed to save notes')
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, ownerNotes: notesDraft.trim() } : r)),
      )
      setEditingNotesId(null)
      router.refresh()
    } catch (err) {
      console.error('Failed to save owner notes:', err)
    } finally {
      setUpdatingId(null)
    }
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    updateQuery({ q: null, status: null, business: null, rating: null, page: 1 })
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Internal Customer Feedback
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Private feedback submitted by customers who rated less than 4 stars instead of posting
            on Google.
          </p>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Feedback</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{stats.totalReviews}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <MessageSquareHeart className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Needs Attention (New)</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{stats.newCount}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Resolved</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.resolvedCount}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Avg Feedback Rating</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{stats.avgRating} ★</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
            <Star className="h-5 w-5 fill-amber-400" />
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between shadow-xs">
        <div className="relative flex-1 w-full lg:max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search feedback, customer name or email..."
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
              <span className="text-[11px]">Loading...</span>
            </div>
          )}

          {/* Business Filter */}
          {businesses.length > 0 && (
            <select
              aria-label="Filter by business"
              value={initialBusinessFilter}
              onChange={(e) => updateQuery({ business: e.target.value, page: 1 })}
              className="h-8 rounded-md border bg-background px-2.5 text-xs text-foreground focus:outline-none"
            >
              <option value="all">All Businesses</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          {/* Rating Filter */}
          <select
            aria-label="Filter by star rating"
            value={initialRatingFilter}
            onChange={(e) => updateQuery({ rating: e.target.value, page: 1 })}
            className="h-8 rounded-md border bg-background px-2.5 text-xs text-foreground focus:outline-none"
          >
            <option value="all">All Ratings</option>
            <option value="1">1 Star</option>
            <option value="2">2 Stars</option>
            <option value="3">3 Stars</option>
          </select>

          {/* Status Filter */}
          <div className="inline-flex rounded-md border bg-background p-0.5 text-xs">
            {(['all', 'new', 'reviewed', 'resolved'] as const).map((statusOpt) => (
              <button
                key={statusOpt}
                type="button"
                onClick={() => updateQuery({ status: statusOpt, page: 1 })}
                className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize transition ${
                  initialStatusFilter === statusOpt
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {statusOpt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback List */}
      {stats.totalReviews === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card p-12 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-3">
            <MessageSquareHeart className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No internal feedback yet</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-md">
            When customers give a rating below 4 stars on your review pages, they are automatically
            routed to your private feedback form and their responses appear here.
          </p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border bg-card p-8 text-center text-xs text-muted-foreground shadow-xs space-y-3">
          <p>No feedback matches your current filters.</p>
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
        <div className="space-y-4">
          <div className={`space-y-3 transition-opacity ${isPending ? 'opacity-60' : 'opacity-100'}`}>
            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-xl border bg-card p-4 sm:p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Stars */}
                      <div className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-2 py-0.5 border border-amber-200">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= review.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-neutral-200 text-neutral-300'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-[11px] font-bold text-amber-900">
                          {review.rating}/5
                        </span>
                      </div>

                      {/* Business Link */}
                      <Link
                        href={`/dashboard/businesses/${review.businessId}/edit`}
                        className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground hover:text-indigo-600 transition"
                      >
                        <Building2 className="h-3 w-3 text-muted-foreground" />
                        <span>{review.businessName}</span>
                      </Link>

                      {/* Status Badge */}
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          STATUS_BADGE_MAP[review.status] || STATUS_BADGE_MAP.new
                        }`}
                      >
                        {review.status}
                      </span>

                      <span className="text-[11px] text-muted-foreground uppercase">
                        via {review.source || 'web'}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-line pt-1">
                      {review.feedback}
                    </p>
                  </div>

                  {/* Status Controls */}
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Change status for review ${review.id}`}
                      value={review.status}
                      disabled={updatingId === review.id}
                      onChange={(e) =>
                        handleStatusUpdate(review.id, e.target.value as ReviewItem['status'])
                      }
                      className="h-8 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                {/* Customer Info & Timestamp */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t text-[11px] text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-foreground font-medium">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      {review.customerName || 'Anonymous Customer'}
                    </span>

                    {review.customerEmail && (
                      <a
                        href={`mailto:${review.customerEmail}`}
                        className="inline-flex items-center gap-1 hover:text-indigo-600 transition"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>{review.customerEmail}</span>
                      </a>
                    )}

                    {review.customerPhone && (
                      <a
                        href={`tel:${review.customerPhone}`}
                        className="inline-flex items-center gap-1 hover:text-indigo-600 transition"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>{review.customerPhone}</span>
                      </a>
                    )}
                  </div>

                  <span>{new Date(review.createdAt).toLocaleString()}</span>
                </div>

                {/* Owner Resolution Notes */}
                <div className="rounded-lg bg-muted/40 p-3 text-xs">
                  {editingNotesId === review.id ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        placeholder="Add private notes about follow-up or resolution..."
                        className="w-full rounded-md border bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={updatingId === review.id}
                          onClick={() => handleSaveNotes(review.id)}
                          className="rounded-md bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNotesId(null)}
                          className="rounded-md border bg-background px-3 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">Internal Note: </span>
                        {review.ownerNotes || 'No internal resolution notes added yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNotesId(review.id)
                          setNotesDraft(review.ownerNotes || '')
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 shrink-0 cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        <span>{review.ownerNotes ? 'Edit Note' : 'Add Note'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <PaginationControls
              pagination={pagination}
              onPageChange={(p) => updateQuery({ page: p })}
              onLimitChange={(l) => updateQuery({ limit: l, page: 1 })}
              limitOptions={[10, 20, 50]}
              itemLabel="feedback entries"
              disabled={isPending}
            />
          </div>
        </div>
      )}
    </div>
  )
}
